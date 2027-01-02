// Exodia 3D body. One WebGL canvas that draws one or several people from the same anatomy model: muscles in the
// colours the app passes in, each muscle as bulky as its strength level, drag to spin, tap a muscle, open one
// person full screen. Nothing here runs until createBodyView() is called; three.js and the model load then.
//
//   const view = await createBodyView({ onPick, onExpand, onCollapse, onLost, names })   // rejects without WebGL
//   view.attach(hostEl)        the host needs a size of its own; call again with the new element after every render
//   view.setPeople([{ id, name, heightCm, sex, head: 'blue' | 'clay' | null, muscles: { chest: { color: '#C96442', level: 3.6 }, ... } }])
//                              head: the Exodia mark: the head and the rest of the body outside the muscles in that colour,
//                              the hand drawn on the head (blue: has Exodia, clay: all Advanced);
//                              headMark: false keeps the colour but leaves the hand off; 'crest' is the newer mark (lab)
//   view.setSelected('chest' | null)
//   view.levelUp(index, key, color, level, fin, pace, via, viaMs)   the muscle drains away and builds back in the new colour and size from the
//                              bottom up, slice by slice; resolves when it has settled. The app then sets the same people.
//   view.setPeople(list, { fade: 600 })     the same people glide to their new colours and sizes instead of swapping
//   view.buildIn(keys, from, ms)             everyone's muscles in keys build up from the bottom together (Aura);
//                              from 'feet': the whole body in one sweep from the soles to the crown
//   view.throwSpin(speed)                    a push to the spin that settles back to the idle turn
//   view.expand(index) / view.collapse()
//   view.destroy()
//   view.stance(from)          how it stands (angle, speed, at rest); given another view's stance it takes that over
//
// stay(), optional: while it says true, a tap beside, Escape and the cross leave the opened figure open.
// onOpen(index), optional: a figure that never opens itself; what would open it calls this instead (the one beside Home).
// covered(), optional: true while something lies over it, so nothing is drawn.
//
// Who does what:
// - A tap on a muscle calls onPick(key, personIndex). The view never changes the selection itself: the app calls
//   setSelected(). In the open view, a tap beside the body while a muscle is selected calls onPick(null, index).
// - A tap on a figure but not on a muscle (head, hands), or a double tap, opens that person: the view expands
//   itself and then calls onExpand(index). A tap on the background, the cross or Esc closes it and calls
//   onCollapse(). expand() and collapse() called by the app do not call back.
// - info(key, personIndex), optional: HTML about the picked muscle in the open view, or '' for none. When it gives
//   some, an (i) follows the muscle's name and opens it in a box; a tap outside, the (i) again or Esc closes it.
//
// Model: Z-Anatomy (Gauthier Kervyn), BodyParts3D (DBCLS), CC BY-SA 4.0. See lab/README.md.

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const MODEL_URL = '/models/anatomy.glb';

const NAMES = { chest: 'Chest', shoulders: 'Shoulders', rearDelts: 'Rear delts', traps: 'Traps', upperBack: 'Upper back', lowerBack: 'Lower back', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Forearms', abs: 'Abs', glutes: 'Glutes', quads: 'Quads', hamstrings: 'Hamstrings', adductors: 'Adductors', calves: 'Calves' };
const GROUPS = Object.keys(NAMES), G_SHOULDER = GROUPS.indexOf('shoulders') + 1, G_HAND = GROUPS.indexOf('forearms') + 1, G_FOOT = GROUPS.indexOf('calves') + 1;
// Seen best from behind (a level-up turns the figure to the side its muscle is on).
const BACK = new Set(['rearDelts', 'traps', 'upperBack', 'lowerBack', 'triceps', 'glutes', 'hamstrings', 'calves']);
// Muscle group from the model's own part name (anterior_delt, vastus_group, ...). The hip flexors show at the
// groin between the quads and take their colour; the neck extensors lie under the traps. Neck flexors, hands and
// feet are not trained as a group and stay plain.
const GROUP = (n) => /hamstring/.test(n) ? 'hamstrings' : /pec/.test(n) ? 'chest' : /posterior_delt/.test(n) ? 'rearDelts' : /delt/.test(n) ? 'shoulders' : /trap|neck_ext/.test(n) ? 'traps' : /triceps/.test(n) ? 'triceps' : /biceps|brachialis/.test(n) ? 'biceps' : /forearm|brachiorad/.test(n) ? 'forearms' : /hip_rotator/.test(n) ? 'glutes' : /lats|rhomboid|teres|rotator|serratus/.test(n) ? 'upperBack' : /erector/.test(n) ? 'lowerBack' : /abdom|oblique/.test(n) ? 'abs' : /glute/.test(n) ? 'glutes' : /rectus_femoris|vastus|hip_flex/.test(n) ? 'quads' : /adductor/.test(n) ? 'adductors' : /gastro|soleus|fibularis|tibialis/.test(n) ? 'calves' : null;
// Colours from theme.css (the hex after each is only used if the theme can't be read).
const theme = (name, fallback) => { try { return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback; } catch { return fallback; } };
const PLAIN = theme('--bodyPlain', '#E9E5DC'), SKIN = theme('--bodySkin', '#F1EEE7'), CLAY = theme('--clay', '#C96442');
// Finishes: 0 matte, 1 titanium, 2 Silver Surfer chrome (Elite). The metal reflects a made-up studio (dark
// floor, bright sky, a horizon line and two soft lights) that stays put while the body turns, so the light slides
// over it. It takes the colour after the fibres, grooves and creases are drawn, so the detail is the same as matte.
// uGilt: how dark it is around the figure. The metal is the same in both, but beside black its gold reads as silver, so there it takes
// more of Elite's own colour and warmer light (Marcus, 28 Dec: "in dark mode, it looks like it has lost a bit of the golden tone").
const GILT = { value: 0 };
const METAL = `
  uniform float uGilt; float mSoft = 0.0; float mMend = 0.0; /* see the mend and vOwn in V_BODY */
  vec3 metalEnv(vec3 r, float rough, vec3 sky){
    vec3 c = mix(vec3(0.2, 0.19, 0.185) + 0.2 * rough + 0.16 * mSoft, sky, smoothstep(-0.3 - 0.5 * rough, 0.25 + 0.6 * rough, r.y));
    c += (1.0 - rough) * 0.45 * exp(-pow((r.y + 0.04) / (0.035 + 0.25 * rough), 2.0));
    c += 1.3 * pow(max(dot(r, normalize(vec3(-0.55, 0.65, 0.55))), 0.0), mix(90.0, 7.0, rough));
    c += 0.5 * pow(max(dot(r, normalize(vec3(0.8, 0.2, 0.4))), 0.0), mix(40.0, 5.0, rough));
    return c; }
  vec3 metalLook(vec3 base, vec3 lit, vec3 n, vec3 v, float fin){
    float away = mMend > 0.0 ? mix(0.3, 0.45, mSoft) - dot(n, v) : 0.0; if (away > 0.0) n = normalize(n + v * mMend * away); /* a point whose normal looks away from you gave plain white */
    vec3 r = reflect(-v, n); float fr = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 4.0), lum = dot(base, vec3(0.299, 0.587, 0.114));
    float shade = clamp(dot(lit, vec3(0.3333)), 0.0, 1.2);
    if (fin < 1.5) { vec3 f0 = mix(base, vec3(lum), 0.3) * 1.08; vec3 e = metalEnv(r, 0.5, vec3(0.93, 0.92, 0.9));
      return mix(f0 * e, vec3(0.4 + 0.6 * lum) * e, 0.5 * fr) * mix(0.6, 1.0, shade); }
    vec3 f0 = mix(vec3(0.94), base, mix(0.68, 0.8, uGilt)); vec3 e = metalEnv(r, mix(0.06, 0.45, mSoft), mix(vec3(0.86, 0.92, 1.0), vec3(0.97, 0.94, 0.9), uGilt));
    return mix(f0 * e, e, fr) * mix(0.8, 1.0, shade); }`;
const DEFAULT_CM = 178;

// Size by strength (look R, "Recommended" in the lab). Every muscle starts from G's build (BASE, pushed out along
// its normals). Strength adds size only where it shows: shoulders, arms, chest, quads and back grow by up to GROW
// times BASE; calves, abs, adductors and hamstrings stay as they are. STEP is how much of that growth each level
// gets: Beginner is a little slimmer than G, Novice about G, Elite the most. Between levels it's a straight line
// (3.6 sits between Intermediate and Advanced). No level: G as it is. A woman's figure starts 20% leaner and grows
// 60% as much.
const BASE = 0.0035;
// The woman's figure: Marcus picked no separate chest form (only the body's shape). true brings the soft form back.
const WOMAN_CHEST = false;
const GROW = { shoulders: 2.6, rearDelts: 2.4, biceps: 2.4, triceps: 2.4, chest: 2, quads: 2.2, forearms: 1.5, traps: 1.6, upperBack: 1.5, lowerBack: 1.2, glutes: 1.2 };
const STEP = [[1, -0.3], [2, 0.25], [3, 0.65], [4, 1], [5, 1.35], [6, 1.5]];
const stepOf = (lv) => {
  if (lv == null || !isFinite(lv)) return 0;
  const l = Math.max(1, Math.min(6, lv));
  for (let i = 1; i < STEP.length; i++) if (l <= STEP[i][0]) { const [a, x] = STEP[i - 1], [b, y] = STEP[i]; return x + (y - x) * (l - a) / (b - a); }
  return STEP[STEP.length - 1][1];
};
const bulkOf = (g, lv, fem) => (fem ? 0.8 : 1) * BASE * (1 + ((GROW[g] || 1) - 1) * stepOf(lv) * (fem ? 0.6 : 1));
// Size by strength for the strong only (createBodyView({ sizing: 'strong' }), Marcus's pick 1B, 16 Nov). From 3.5
// up (a strong Intermediate, Advanced, Elite) everything is exactly as above. Below that the body is let down:
// - Muscles: Novice 2.0 is G's own build (nothing added), a Beginner a thin layer over the model's own surface
//   (LEAN; never drawn inwards, which opened gaps). Under G every group takes part by at least SLIM, also the ones
//   that never grow (abs, calves). A muscle with no level goes with the person's average, never above G.
// - Shape (SHAPES below): the weaker the arms, the thinner the arms and the flatter the shoulder caps, about each
//   arm's own line, so the body keeps its width; a Beginner's whole frame is slim.
// - Width from body weight: the 12% only from Advanced; up to 3.5 at most 3%, so a heavier friend is not broader
//   than a stronger one.
const STEP_P = [[1, -1], [2, 0], [3, 0.5], [3.5, 0.825]], LEAN = 0.22, SLIM = 0.6;
const stepOfP = (lv) => { const l = Math.max(1, Math.min(3.5, lv));
  for (let i = 1; i < STEP_P.length; i++) if (l <= STEP_P[i][0]) { const [a, x] = STEP_P[i - 1], [b, y] = STEP_P[i]; return x + (y - x) * (l - a) / (b - a); }
  return STEP_P[STEP_P.length - 1][1]; };
const bulkStrong = (g, lv, fem, avg) => { if (lv >= 3.5) return bulkOf(g, lv, fem);
  const s = lv > 0 ? stepOfP(lv) : avg > 0 ? Math.min(0, stepOfP(avg)) : 0, grow = (GROW[g] || 1) - 1;
  return (fem ? 0.8 : 1) * BASE * Math.max(LEAN, 1 + (s < 0 ? Math.max(grow, SLIM) : grow) * s * (fem ? 0.6 : 1)); };
const frameCap = (lv) => (lv >= 4 ? 1.12 : lv >= 3.5 ? 1.03 + (lv - 3.5) * 0.18 : 1.03);
// Looks. R: G's real light and deep creases, colour to every muscle's edge (no pale tendon ends). F: the earlier
// look with fibre lines you can see. D: no fibre lines.
const LOOKS = {
  R: { groove: 0.05, bump: 0.55, crease: 0.8, sheen: 0.13, warm: 0.75, tendon: 0 },
  F: { groove: 0.2, bump: 1, crease: 0.6, sheen: 0.05, warm: 0.35, tendon: 0.45 },
  D: { groove: 0, bump: 0, crease: 0, sheen: 0, warm: 0, tendon: 0 },
};

// ---------- loading (once per page, shared by every view) ----------

// The model is a plain .glb (positions, normals, baked shade as vertex colour, no extensions), so it is read here
// directly. three's GLTFLoader imports the bare name 'three', which only resolves with an import map in the page.
const parseGlb = (THREE, buf) => {
  const dv = new DataView(buf);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('body3d: not a glb');
  const jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl))), bin = 20 + jl + 8;
  const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
  const read = (ai) => {
    const a = json.accessors[ai], bv = json.bufferViews[a.bufferView], n = SIZE[a.type], ct = a.componentType, by = BYTES[ct];
    const stride = bv.byteStride || n * by, off = bin + (bv.byteOffset || 0) + (a.byteOffset || 0), k = a.normalized ? NORM[ct] : 1;
    const out = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < n; c++) { const o = off + i * stride + c * by;
      out[i * n + c] = (ct === 5126 ? dv.getFloat32(o, true) : ct === 5123 ? dv.getUint16(o, true) : ct === 5125 ? dv.getUint32(o, true) : ct === 5121 ? dv.getUint8(o) : ct === 5122 ? dv.getInt16(o, true) : dv.getInt8(o)) / k; }
    return { a: out, n, count: a.count };
  };
  const parts = [], v = new THREE.Vector3(), nm = new THREE.Matrix3();
  const walk = (ni, parent, top) => {
    const nd = json.nodes[ni], local = new THREE.Matrix4();
    if (nd.matrix) local.fromArray(nd.matrix);
    else local.compose(new THREE.Vector3(...(nd.translation || [0, 0, 0])), new THREE.Quaternion(...(nd.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(nd.scale || [1, 1, 1])));
    const world = parent.clone().multiply(local), name = top || nd.name || '';
    if (nd.mesh !== undefined) for (const pr of json.meshes[nd.mesh].primitives) {
      if (pr.attributes.POSITION === undefined || pr.attributes.NORMAL === undefined) continue;
      const p = read(pr.attributes.POSITION), n = read(pr.attributes.NORMAL), c = pr.attributes.COLOR_0 !== undefined ? read(pr.attributes.COLOR_0) : null;
      nm.getNormalMatrix(world);
      for (let i = 0; i < p.count; i++) {
        v.fromArray(p.a, i * 3).applyMatrix4(world).toArray(p.a, i * 3);
        v.fromArray(n.a, i * 3).applyMatrix3(nm).normalize().toArray(n.a, i * 3);
      }
      let idx; if (pr.indices !== undefined) idx = read(pr.indices).a; else { idx = new Float32Array(p.count); for (let i = 0; i < p.count; i++) idx[i] = i; }
      let ao = null; if (c) { ao = new Float32Array(p.count); for (let i = 0; i < p.count; i++) ao[i] = c.a[i * c.n]; }
      parts.push({ name, pos: p.a, nor: n.a, ao, idx, count: p.count });
    }
    for (const ch of nd.children || []) walk(ch, world, name);
  };
  for (const r of json.scenes[json.scene || 0].nodes) walk(r, new THREE.Matrix4(), null);
  return shinToCalf(parts);
};
// The shin bone in front and the Achilles tendon behind showed as white strips down the calves (Marcus, 28 Nov):
// between knee and ankle they're drawn as calf, so the lower leg is one colour. Knee and feet stay plain.
const SHIN = [-0.845, -0.43];
const shinToCalf = (parts) => {
  const out = [];
  for (const o of parts) {
    if (!/context_(bone|tendon)/.test(o.name)) { out.push(o); continue; }
    const keep = [], move = [], y = (v) => o.pos[v * 3 + 1];
    for (let t = 0; t < o.idx.length; t += 3) { const a = o.idx[t], b = o.idx[t + 1], c = o.idx[t + 2], m = (y(a) + y(b) + y(c)) / 3;
      (m > SHIN[0] && m < SHIN[1] ? move : keep).push(a, b, c); }
    if (!move.length) { out.push(o); continue; }
    const map = new Map(), pos = [], nor = [], ao = [];
    const idx = Uint32Array.from(move, (v) => { if (!map.has(v)) { map.set(v, map.size); for (let k = 0; k < 3; k++) { pos.push(o.pos[v * 3 + k]); nor.push(o.nor[v * 3 + k]); } if (o.ao) ao.push(o.ao[v]); } return map.get(v); });
    out.push({ ...o, idx: Uint32Array.from(keep) }, { name: 'gastrocnemius_shin', pos: Float32Array.from(pos), nor: Float32Array.from(nor), ao: o.ao ? Float32Array.from(ao) : null, idx, count: map.size });
  }
  return out;
};

// One geometry for all muscles and one for everything else (head, bones, hands, feet): two draw calls a figure.
// Each vertex carries its group, baked shade, where its muscle's fibres run to and how near it is to the muscle's
// ends, so one shader can colour, bulk, draw the fibres and pale the tendon ends.
const WRIST = 0.004; // the height of the wrist crease in the model
/* Where a point is on the standing body (aRest, aRestN). Its fibres, the fade at the wrist and the way it grows are counted from there, so
   they stay on it when the figure is turned into a lift (lift3d.js). On the standing figure they are its own points, nothing extra. */
const rested = (geo) => { geo.setAttribute('aRest', geo.getAttribute('position')); geo.setAttribute('aRestN', geo.getAttribute('normal')); return geo; };
const merge = (THREE, parts, R = 0) => {
  let nv = 0, ni = 0; for (const o of parts) { nv += o.count; ni += o.idx.length; }
  let pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), axis = new Float32Array(nv * 3), col = new Float32Array(nv * 3), apex = new Float32Array(nv * 4);
  let ao = new Float32Array(nv), end = new Float32Array(nv), grp = new Float32Array(nv), pid = new Float32Array(nv), kind = new Uint8Array(nv), idx = new Uint32Array(ni);
  let vo = 0, io = 0, headI = null, np = 0;
  for (const o of parts) {
    const cnt = o.count, ctx = /context/.test(o.name), skin = /skin/.test(o.name), head = /body_context/.test(o.name);
    const gi = ctx ? 0 : GROUPS.indexOf(GROUP(o.name)) + 1;
    pos.set(o.pos, vo * 3); nor.set(o.nor, vo * 3); pid.fill(np++, vo, vo + cnt);
    if (/lower_lats/.test(o.name)) kind.fill(1, vo, vo + cnt); if (/erector/.test(o.name)) kind.fill(2, vo, vo + cnt); if (/hip_flex/.test(o.name)) kind.fill(3, vo, vo + cnt); if (/forearm|brachiorad/.test(o.name)) kind.fill(4, vo, vo + cnt);
    // The deep belly muscle sits a millimetre or two under the obliques; tucked a little further in, the two never
    // fight for the same pixel (a flicker beside the abs while the body turns).
    // The edges of the abs. The obliques end in a ragged rim that lay on top of the six-pack's clean edge. So the
    // six-pack is a little wider and the rim of the obliques dips 4 mm under it: the seam you see is the six-pack's
    // own smooth edge. The deep belly muscle goes 10 mm in, so no two sheets share a depth.
    if (/rectus_abdominis/.test(o.name)) for (let i = vo; i < vo + cnt; i++) { const ax = Math.abs(pos[i * 3]), t = Math.min(1, Math.max(0, (ax - 0.035) / 0.05)); pos[i * 3] += Math.sign(pos[i * 3]) * 0.008 * t * t * (3 - 2 * t); }
    if (/obliques/.test(o.name)) for (let i = vo; i < vo + cnt; i++) { const ax = Math.abs(pos[i * 3]), t = Math.min(1, Math.max(0, (ax - 0.085) / 0.035)), w = 1 - t * t * (3 - 2 * t); for (let k = 0; k < 3; k++) pos[i * 3 + k] -= nor[i * 3 + k] * 0.004 * w; }
    if (/transverse_abdominis/.test(o.name)) for (let i = vo * 3; i < (vo + cnt) * 3; i++) pos[i] -= nor[i] * 0.01;
    // Only a marker (1 skin, 0 plain): the colours are uniforms, so the dev colours change them live.
    const cc = skin ? 1 : 0;
    for (let i = 0; i < cnt; i++) { ao[vo + i] = o.ao && !skin && !head ? o.ao[i] : 1; grp[vo + i] = gi; col.set([cc, cc, cc], (vo + i) * 3); }
    // Fibre direction. Real fibres fan: a pec runs from the sternum and collarbone to one spot on the upper arm,
    // glutes, lats and delts converge the same way. So each muscle (left and right apart, both live in one mesh)
    // gets a point its fibres run towards: find the long axis, compare how wide the muscle is at its two ends, and
    // put the point beyond the narrow end where the two widths would meet. Equal ends put it far away, which
    // gives straight parallel fibres.
    if (!ctx) for (const s of [1, -1]) {
      const ids = []; for (let i = 0; i < cnt; i++) if (pos[(vo + i) * 3] * s >= 0) ids.push(vo + i);
      if (ids.length < 4) { for (const i of ids) { axis.set([0, 1, 0], i * 3); apex.set([0, -100, 0, 100], i * 4); } continue; }
      const P = (i, t = new THREE.Vector3()) => t.fromArray(pos, i * 3);
      const m = new THREE.Vector3(); for (const i of ids) m.add(P(i)); m.divideScalar(ids.length);
      const k = [0, 0, 0, 0, 0, 0];
      for (const i of ids) { const x = pos[i * 3] - m.x, y = pos[i * 3 + 1] - m.y, z = pos[i * 3 + 2] - m.z; k[0] += x * x; k[1] += x * y; k[2] += x * z; k[3] += y * y; k[4] += y * z; k[5] += z * z; }
      const a = new THREE.Vector3(0.1, 1, 0.1);
      for (let q = 0; q < 24; q++) a.set(k[0] * a.x + k[1] * a.y + k[2] * a.z, k[1] * a.x + k[3] * a.y + k[4] * a.z, k[2] * a.x + k[4] * a.y + k[5] * a.z).normalize();
      let lo = Infinity, hi = -Infinity; const t0 = new THREE.Vector3(); const pr = (i) => P(i, t0).sub(m).dot(a);
      for (const i of ids) { const d = pr(i); lo = Math.min(lo, d); hi = Math.max(hi, d); }
      const slice = (f) => { const part = ids.filter((i) => f(pr(i))); const c = new THREE.Vector3(); for (const i of part) c.add(P(i)); c.divideScalar(Math.max(1, part.length));
        let w = 0; for (const i of part) { P(i, t0).sub(c); const d = t0.dot(a); w += t0.lengthSq() - d * d; } return { c, w: Math.sqrt(w / Math.max(1, part.length)) }; };
      const sl = slice((d) => d < lo + (hi - lo) * 0.3), sh = slice((d) => d > hi - (hi - lo) * 0.3);
      const [nar, wide] = sl.w <= sh.w ? [sl, sh] : [sh, sl];
      const A2 = wide.c.clone().sub(nar.c); const L = Math.max(1e-5, A2.length()); A2.divideScalar(L);
      let tmin = Infinity; for (const i of ids) tmin = Math.min(tmin, P(i, t0).sub(nar.c).dot(A2));
      const meet = wide.w - nar.w > 1e-6 ? L * nar.w / (wide.w - nar.w) : 1e9;
      const ad = Math.min(Math.max(meet * 0.8, -tmin + 0.15 * L), 40 * L);
      const ap = nar.c.clone().addScaledVector(A2, -ad);
      let rmin = Infinity, rmax = -Infinity; for (const i of ids) { const r = P(i, t0).sub(ap).dot(A2); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); }
      for (const i of ids) { axis.set([A2.x, A2.y, A2.z], i * 3); apex.set([ap.x, ap.y, ap.z, rmax], i * 4); end[i] = Math.abs(P(i, t0).sub(ap).dot(A2) - (rmin + rmax) / 2) / Math.max(1e-6, (rmax - rmin) / 2); }
    } else for (let i = 0; i < cnt; i++) { axis.set([0, 1, 0], (vo + i) * 3); apex.set([0, -100, 0, 100], (vo + i) * 4); }
    for (let i = 0; i < o.idx.length; i++) idx[io + i] = o.idx[i] + vo;
    if (head) headI = [io, io + o.idx.length, vo, vo + cnt];
    vo += cnt; io += o.idx.length;
  }
  // Some parts (the head above all) have triangles wound the wrong way, which is why the head showed as a hollow
  // mask. Turn every triangle to face the way its normals point.
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3(), fn = new THREE.Vector3();
  for (let i = 0; i < ni; i += 3) { const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    A.fromArray(pos, a * 3); B.fromArray(pos, b * 3); Cc.fromArray(pos, c * 3); fn.crossVectors(B.sub(A), Cc.sub(A));
    const d = fn.x * (nor[a * 3] + nor[b * 3] + nor[c * 3]) + fn.y * (nor[a * 3 + 1] + nor[b * 3 + 1] + nor[c * 3 + 1]) + fn.z * (nor[a * 3 + 2] + nor[b * 3 + 2] + nor[c * 3 + 2]);
    if (d < 0) { idx[i + 1] = c; idx[i + 2] = b; } }
  // The head is worse: whole patches of it face inwards, normals and all. Rebuild it: walk from triangle to
  // triangle over shared edges so they all face the same way, turn the lot outwards, then smooth new normals.
  if (headI) { const [i0, i1, v0, v1] = headI; const nt = (i1 - i0) / 3;
    const weld = new Int32Array(v1 - v0), seen = new Map();
    for (let i = v0; i < v1; i++) { const key = Math.round(pos[i * 3] * 2e4) + ',' + Math.round(pos[i * 3 + 1] * 2e4) + ',' + Math.round(pos[i * 3 + 2] * 2e4); let w = seen.get(key); if (w === undefined) { w = seen.size; seen.set(key, w); } weld[i - v0] = w; }
    const wv = (t, k) => weld[idx[i0 + t * 3 + k] - v0];
    const edges = new Map();
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = wv(t, k), b = wv(t, (k + 1) % 3); if (a === b) continue; const key = a < b ? a * 65536 + b : b * 65536 + a; let e = edges.get(key); if (!e) edges.set(key, e = []); e.push(t); }
    const dirOf = (t, a, b) => { for (let k = 0; k < 3; k++) if (wv(t, k) === a && wv(t, (k + 1) % 3) === b) return 1; return -1; };
    const done = new Uint8Array(nt), part = new Int32Array(nt); let np = 0;
    for (let s = 0; s < nt; s++) { if (done[s]) continue; done[s] = 1; part[s] = np; const q = [s];
      while (q.length) { const t = q.pop();
        for (let k = 0; k < 3; k++) { const a = wv(t, k), b = wv(t, (k + 1) % 3); if (a === b) continue; const e = edges.get(a < b ? a * 65536 + b : b * 65536 + a);
          for (const u of e) { if (done[u]) continue; done[u] = 1; part[u] = np; if (dirOf(u, a, b) === 1) { const j = i0 + u * 3, x = idx[j + 1]; idx[j + 1] = idx[j + 2]; idx[j + 2] = x; } q.push(u); } } }
      np++; }
    const hc = new THREE.Vector3(); for (let i = v0; i < v1; i++) hc.add(A.fromArray(pos, i * 3)); hc.divideScalar(v1 - v0);
    const vol = new Float64Array(np);
    for (let t = 0; t < nt; t++) { const j = i0 + t * 3; A.fromArray(pos, idx[j] * 3).sub(hc); B.fromArray(pos, idx[j + 1] * 3).sub(hc); Cc.fromArray(pos, idx[j + 2] * 3).sub(hc); vol[part[t]] += A.dot(fn.crossVectors(B, Cc)); }
    const wn = new Float32Array(seen.size * 3);
    for (let t = 0; t < nt; t++) { const j = i0 + t * 3; if (vol[part[t]] < 0) { const x = idx[j + 1]; idx[j + 1] = idx[j + 2]; idx[j + 2] = x; }
      A.fromArray(pos, idx[j] * 3); B.fromArray(pos, idx[j + 1] * 3); Cc.fromArray(pos, idx[j + 2] * 3); fn.crossVectors(B.sub(A), Cc.sub(A));
      for (let k = 0; k < 3; k++) { const w = weld[idx[j + k] - v0] * 3; wn[w] += fn.x; wn[w + 1] += fn.y; wn[w + 2] += fn.z; } }
    for (let i = v0; i < v1; i++) { const w = weld[i - v0] * 3; fn.set(wn[w], wn[w + 1], wn[w + 2]).normalize(); nor.set([fn.x, fn.y, fn.z], i * 3); } }
  // The low back. In the model the erectors lie under the lower lats, so from behind the lumbar area showed lat
  // colour. What covers them there is the lats' flat tendon sheet, so the whole lower lats count as lower back, up
  // to their natural seam with the upper lats just under the ribs, and out to their own edge; the erectors above
  // that line (they run on up to the skull) are not the low back and stay plain. The hip flexors are not cut: they
  // show with the quads all the way up to the spine, where the muscle really goes (a straight cut at the hip bone
  // showed as a flat top on the quads in the see-through view). The K === 3 branch below is kept for that cut.
  // Every triangle a line crosses is cut along it, so colour ends on a clean edge, not a fade across a triangle.
  const gLow = GROUPS.indexOf('lowerBack') + 1, gUp = GROUPS.indexOf('upperBack') + 1, gQ = GROUPS.indexOf('quads') + 1, gFo = GROUPS.indexOf('forearms') + 1;
  // The wrist (K === 4). The forearm muscles run on as tendons over the hand into the fingers and took the forearm
  // colour with them (blue fingers). They are cut the same way 3 cm into the hand: below that they are no group
  // (plain), and the shader fades the colour out between the wrist crease and the cut.
  if (R > 0) for (const K of [1, 4]) {
    const f = (i) => pos[i * 3 + 1] - (K === 4 ? WRIST - 0.03 : K === 3 ? 0.1 : 0.32), ok = (k) => (K === 4 ? k === 4 : K === 3 ? k === 3 : k === 1 || k === 2);
    const gOf = (i, inn) => (K === 4 ? (inn ? 0 : gFo) : K === 3 ? (inn ? gQ : 0) : inn ? gLow : kind[i] === 1 ? gUp : 0);
    // Typed arrays with room for the new corners (a cut adds at most four per triangle it crosses, and few cross).
    const cap = nv + 24000, grow = (A, n) => { const B = new A.constructor(cap * n); B.set(A); return B; };
    const P = grow(pos, 3), N = grow(nor, 3), AX = grow(axis, 3), CO = grow(col, 3), AP = grow(apex, 4), O = grow(ao, 1), E = grow(end, 1), G = grow(grp, 1), PI = grow(pid, 1), KI = grow(kind, 1);
    const I = new Uint32Array(idx.length * 3); let ni2 = 0, nv2 = nv;
    for (let i = 0; i < nv; i++) if (ok(kind[i])) G[i] = gOf(i, f(i) < 0);
    const cache = new Map();
    const at = (a, b, inn) => { const key = (a * 2 + (inn ? 1 : 0)) * 4194304 + b; let v = cache.get(key); if (v !== undefined) return v;
      const t = f(a) / (f(a) - f(b)); v = nv2++;
      const mix = (arr, n) => { for (let k = 0; k < n; k++) arr[v * n + k] = arr[a * n + k] + (arr[b * n + k] - arr[a * n + k]) * t; };
      mix(P, 3); mix(N, 3); const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[v * 3 + k] /= l;
      mix(AX, 3); mix(CO, 3); mix(AP, 4); mix(O, 1); mix(E, 1); PI[v] = PI[a]; KI[v] = KI[a]; G[v] = gOf(a, inn); cache.set(key, v); return v; };
    const put = (...v) => { for (const x of v) I[ni2++] = x; };
    for (let t = 0; t < idx.length; t += 3) { const v0 = idx[t], v1 = idx[t + 1], v2 = idx[t + 2];
      if (!ok(kind[v0]) || kind[v0] !== kind[v1] || kind[v0] !== kind[v2]) { put(v0, v1, v2); continue; }
      const v = [v0, v1, v2], s3 = [f(v0) < 0, f(v1) < 0, f(v2) < 0]; if (s3[0] === s3[1] && s3[1] === s3[2]) { put(v0, v1, v2); continue; }
      const k = s3[0] === s3[1] ? 2 : s3[0] === s3[2] ? 1 : 0, L = v[k], p = v[(k + 1) % 3], q = v[(k + 2) % 3], li = s3[k]; // the corner alone on its side
      put(L, at(L, p, li), at(L, q, li), at(L, p, !li), p, q, at(L, p, !li), q, at(L, q, !li)); }
    nv = nv2; pos = P.slice(0, nv * 3); nor = N.slice(0, nv * 3); axis = AX.slice(0, nv * 3); col = CO.slice(0, nv * 3); apex = AP.slice(0, nv * 4);
    ao = O.slice(0, nv); end = E.slice(0, nv); grp = G.slice(0, nv); pid = PI.slice(0, nv); kind = KI.slice(0, nv); idx = I.slice(0, ni2); }
  // Bulk per vertex. A muscle's ends stay near the bone, but where an end lies under or against another muscle's
  // belly (the middle traps under the upper traps at the base of the neck) it rises with that neighbour, so the
  // two meet without a step and no dark pit opens between them.
  const lift = new Float32Array(nv); for (let i = 0; i < nv; i++) { const t = Math.min(1, Math.max(0, (end[i] - 0.5) / 0.5)); lift[i] = 1 - 0.85 * t * t * (3 - 2 * t); }
  if (R > 0) { const L = 0.03, cells = new Map(), cf = (i, k) => Math.floor(pos[i * 3 + k] / L), ck = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
    // Only bellies can lift an end, and every second point is plenty to find them (the result is smooth anyway).
    for (let i = 0; i < nv; i += 2) { if (!grp[i] || lift[i] < 0.6) continue; const k = ck(cf(i, 0), cf(i, 1), cf(i, 2)); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(i); }
    const base = lift.slice();
    for (let i = 0; i < nv; i++) { if (!grp[i] || base[i] > 0.99) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], cx = cf(i, 0), cy = cf(i, 1), cz = cf(i, 2); let m = base[i];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const cell = cells.get(ck(cx + a, cy + b, cz + c)); if (!cell) continue;
        for (const j of cell) { if (base[j] <= m || pid[j] === pid[i]) continue; const dx = pos[j * 3] - x, dy = pos[j * 3 + 1] - y, dz = pos[j * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= L * L) continue; const d = Math.sqrt(d2) / L; m = Math.max(m, base[j] * (1 - d * d * (3 - 2 * d)) + base[i] * d * d * (3 - 2 * d)); } }
      lift[i] = m; } }
  // Neighbours. For every muscle vertex: the nearest vertex of another muscle group within R, and how near it is.
  // The shader moves the two towards the same bulk where they meet (see V_BODY). A grid keeps the search short.
  const near = new Float32Array(nv * 2);
  if (R > 0) { const cells = new Map(), ck = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512), cf = (i, k) => Math.floor(pos[i * 3 + k] / R);
    // Every second point: the nearest one is still found to within a few mm.
    for (let i = 0; i < nv; i += 2) { if (!grp[i]) continue; const k = ck(cf(i, 0), cf(i, 1), cf(i, 2)); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(i); }
    for (let i = 0; i < nv; i++) { const g = grp[i]; if (!g) continue; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], cx = cf(i, 0), cy = cf(i, 1), cz = cf(i, 2); let best = R * R, bg = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const cell = cells.get(ck(cx + a, cy + b, cz + c)); if (!cell) continue;
        for (const j of cell) { if (grp[j] === g) continue; const dx = pos[j * 3] - x, dy = pos[j * 3 + 1] - y, dz = pos[j * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < best) { best = d2; bg = grp[j]; } } }
      if (bg) { const d = Math.sqrt(best) / R; near[i * 2] = bg; near[i * 2 + 1] = 0.5 * (1 - d * d * (3 - 2 * d)); } } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('aNear', new THREE.BufferAttribute(near, 2)); geo.setAttribute('aLift', new THREE.BufferAttribute(lift, 1));
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aAxis', new THREE.BufferAttribute(axis, 3)); geo.setAttribute('aApex', new THREE.BufferAttribute(apex, 4));
  geo.setAttribute('aO', new THREE.BufferAttribute(ao, 1)); geo.setAttribute('aEnd', new THREE.BufferAttribute(end, 1)); geo.setAttribute('aGroup', new THREE.BufferAttribute(grp, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingBox(); geo.computeBoundingSphere(); geo.userData.grp = grp; geo.userData.pid = Uint8Array.from(pid); geo.userData.names = parts.map((o) => o.name); /* which part each point is of, for the lift */ rested(geo);
  // Each group's lowest and highest point, so a muscle can be built from its own bottom to its own top (level-up).
  { const lo = new Array(16).fill(Infinity), hi = new Array(16).fill(-Infinity); for (let i = 0; i < nv; i++) { const g = grp[i], y = pos[i * 3 + 1]; if (y < lo[g]) lo[g] = y; if (y > hi[g]) hi[g] = y; }
    for (let g = 0; g < 16; g++) if (lo[g] > hi[g]) { lo[g] = 0; hi[g] = 1; } geo.userData.lo = lo; geo.userData.hi = hi; }
  // The head, for the Exodia mark: which points are the head, and the box the mark is laid over (seen from the front).
  if (headI && !R) { const [, , v0, v1] = headI, hd = new Float32Array(nv); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity, zs = 0;
    for (let i = v0; i < v1; i++) { hd[i] = 1; x0 = Math.min(x0, pos[i * 3]); x1 = Math.max(x1, pos[i * 3]); y0 = Math.min(y0, pos[i * 3 + 1]); y1 = Math.max(y1, pos[i * 3 + 1]); z0 = Math.min(z0, pos[i * 3 + 2]); z1 = Math.max(z1, pos[i * 3 + 2]); zs += pos[i * 3 + 2]; }
    geo.setAttribute('aHead', new THREE.BufferAttribute(hd, 1)); geo.userData.head = [(x0 + x1) / 2, y0, y1, x1 - x0, zs / (v1 - v0), z0, z1]; }
  return geo;
};

// A good computer draws the muscles rounder (Marcus, 2 Jan: "i want best posibel and never experice lag i have mac m5"): every triangle becomes
// four, the new corners on the curve the normals ask for, so an outline is round where it was a row of flat bits. Done in the worker, last,
// on the finished figure: its own points stay first and as they were, so what is counted in points (the dust, a pick, n0) is as before.
const RICH = typeof document !== 'undefined' && typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches && (navigator.hardwareConcurrency || 0) >= 8 && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
const rounder = (geo) => {
  const from = geo.index.array, n0 = geo.getAttribute('position').count, most = n0 + from.length, names = Object.keys(geo.attributes).filter((name) => !/^aRest/.test(name)), lists = names.map((name) => { const a = geo.getAttribute(name), to = new a.array.constructor(most * a.itemSize); to.set(a.array); return [name, to, a.itemSize]; });
  const at = Object.fromEntries(lists.map(([name, to]) => [name, to])), P = at.position, N = at.normal, pid = new Uint8Array(most), idx = new Uint32Array(from.length * 4), seen = new Map(); pid.set(geo.userData.pid); let n = n0, o = 0;
  const mid = (a, b) => { const key = a < b ? a * 2097152 + b : b * 2097152 + a; let v = seen.get(key); if (v !== undefined) return v; v = n++; seen.set(key, v);
    for (const [, to, size] of lists) for (let k = 0; k < size; k++) to[v * size + k] = (to[a * size + k] + to[b * size + k]) / 2;
    pid[v] = pid[a]; at.aGroup[v] = at.aGroup[a]; for (let k = 0; k < 4; k++) at.aApex[v * 4 + k] = at.aApex[a * 4 + k]; for (let k = 0; k < 3; k++) at.aAxis[v * 3 + k] = at.aAxis[a * 3 + k];
    const near = at.aNear[a * 2 + 1] >= at.aNear[b * 2 + 1] ? a : b; at.aNear[v * 2] = at.aNear[near * 2]; if (at.aNear[a * 2] !== at.aNear[b * 2]) at.aNear[v * 2 + 1] = at.aNear[near * 2 + 1] / 2; /* which neighbour is a name, not a number */
    a *= 3; b *= 3; v *= 3; let wa = 0, wb = 0, same = 0; for (let k = 0; k < 3; k++) { const d = P[b + k] - P[a + k]; wa += d * N[a + k]; wb -= d * N[b + k]; same += N[a + k] * N[b + k]; }
    if (same > 0.3) for (let k = 0; k < 3; k++) P[v + k] -= (wa * N[a + k] + wb * N[b + k]) / 8; /* a sharp edge stays sharp */
    const l = Math.hypot(N[v], N[v + 1], N[v + 2]) || 1; N[v] /= l; N[v + 1] /= l; N[v + 2] /= l; return v / 3; };
  for (let i = 0; i < from.length; i += 3) { const a = from[i], b = from[i + 1], c = from[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); for (const v of [a, x, z, x, b, y, z, y, c, x, y, z]) idx[o++] = v; }
  for (const [name, to, size] of lists) geo.getAttribute(name).array = to.slice(0, n * size);
  geo.index.array = idx; Object.assign(geo.userData, { pid: pid.slice(0, n), n0, coarse: from }); return geo; }; // its box and middle stay the first figure's, so nobody stands other than before

// A woman's shape from the same model: narrower shoulders, ribcage and waist, wider hips, fuller glutes, arms moved
// in with the shoulders. The pec keeps its own flat fan shape; the breast lies on it as a separate soft form (see
// the view). Normals follow the same bend (inverse transpose of the local stretch), so light sits right.
// Width (x) and depth (z) by height: an hourglass. Neck, shoulders and ribcage narrower, waist much narrower,
// hips and the top of the thighs wider, glutes fuller; arms slimmer and moved in with the shoulders; head a little
// smaller. Heights are the model's (feet -0.9, crown 0.9). Same shape as the lab's woman.
const SX = [[0.86, 0.93], [0.74, 0.84], [0.66, 0.83], [0.56, 0.84], [0.45, 0.86], [0.33, 0.84], [0.22, 0.78], [0.12, 0.92], [0.02, 1.1], [-0.08, 1.13], [-0.2, 1.08], [-0.36, 1.03], [-0.55, 1.0]];
const SZ = [[0.3, 1], [0.2, 0.93], [0.1, 1]];
const ARM = [[0.55, 0.215], [0.3, 0.24], [0.05, 0.28], [-0.15, 0.3]];
const keyAt = (keys, y) => { if (y >= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (y >= keys[i][0]) { const [a, x] = keys[i - 1], [b, w] = keys[i], t = (y - b) / (a - b); return w + (x - w) * t * t * (3 - 2 * t); } return keys[keys.length - 1][1]; };
const FEMALE = (x, y, z) => {
  const ax = Math.abs(x), sg = Math.sign(x) || 1, arm = Math.min(1, Math.max(0, (ax - 0.17) / 0.04)), sm = arm * arm * (3 - 2 * arm);
  const tX = x * keyAt(SX, y), tZ = z * keyAt(SZ, y) * (z < 0 ? 1 + 0.14 * Math.exp(-(((y + 0.03) / 0.1) ** 2)) : 1);
  const cx = keyAt(ARM, y), aX = sg * (cx + (ax - cx) * 0.86 - 0.036), aZ = -0.02 + (z + 0.02) * 0.86;
  let X = tX + (aX - tX) * sm, Y = y, Z = tZ + (aZ - tZ) * sm;
  if (y > 0.7) { Y = 0.7 + (y - 0.7) * 0.94; Z *= 0.94; } // a smaller head
  return [X, Y, Z]; };
// SHAPES: a weaker body from the same model, made the way the woman's shape is. a: how thin the arms and shoulder
// caps are (0 from Advanced, 1 a Beginner), about each arm's own line. t: a Beginner's frame (0 from Novice 2.0, 1 at
// Beginner 1.0): shoulders and ribcage narrower, chest flatter, legs thinner about their own line, arms moved in with
// the shoulders. Keys are [height, scale at full strength of a or t].
const TX = [[0.72, 1], [0.64, 0.9], [0.55, 0.875], [0.4, 0.885], [0.25, 0.92], [0.1, 0.95], [0, 0.96]];
const TZ = [[0.7, 1], [0.55, 0.9], [0.4, 0.86], [0.25, 0.9], [0.1, 0.93], [0, 0.95]];
const LS = [[-0.02, 0.95], [-0.15, 0.86], [-0.4, 0.88], [-0.55, 0.86], [-0.75, 0.94], [-0.82, 1]], LZ = [[-0.1, -0.01], [-0.3, -0.018], [-0.4, -0.029], [-0.5, -0.053], [-0.7, -0.055], [-0.8, -0.049]];
const AS = [[0.64, 0.9], [0.57, 0.7], [0.47, 0.74], [0.3, 0.78], [0.15, 0.82], [0.03, 0.9], [-0.02, 1]];
const AX = [[0.6, 0.2], [0.5, 0.207], [0.4, 0.207], [0.3, 0.23], [0.2, 0.246], [0.1, 0.257], [0, 0.285], [-0.12, 0.29]], AZ = [[0.55, -0.045], [0.3, -0.043], [0.2, -0.03], [0.1, -0.011], [0, 0.019], [-0.12, 0.056]];
const slimAt = (a, t) => (x, y, z) => {
  const ax = Math.abs(x), sg = Math.sign(x) || 1, arm = Math.min(1, Math.max(0, (ax - 0.17) / 0.04)), sm = arm * arm * (3 - 2 * arm);
  const kx = 1 - t * (1 - keyAt(TX, y)), kz = 1 - t * (1 - keyAt(TZ, y)), ls = 1 - t * (1 - keyAt(LS, y)), lz = keyAt(LZ, y);
  const lg = Math.min(1, Math.max(0, -y / 0.12)), leg = lg * lg * (3 - 2 * lg);
  const X = x * kx + (sg * (0.09 + (ax - 0.09) * ls) - x * kx) * leg, Z = z * kz + (lz + (z - lz) * ls - z * kz) * leg;
  const as = 1 - a * (1 - keyAt(AS, y)), cx = keyAt(AX, y), cz = keyAt(AZ, y), inX = t * (1 - keyAt(TX, Math.max(y, 0.5))) * 0.165;
  const aX = sg * (cx + (ax - cx) * as - inX), aZ = cz + (z - cz) * as;
  return [X + (aX - X) * sm, y, Z + (aZ - Z) * sm]; };
const femalePart = (THREE, o, female = FEMALE) => { // any shape function
  const pos = new Float32Array(o.pos.length), nor = new Float32Array(o.nor.length), m = new THREE.Matrix3(), n = new THREE.Vector3(), e = 0.002;
  for (let q = 0; q < o.pos.length; q += 3) { const x = o.pos[q], y = o.pos[q + 1], z = o.pos[q + 2];
    const d = (k) => { const a = [x, y, z], b = [x, y, z]; a[k] += e; b[k] -= e; const fa = female(...a), fb = female(...b); return [(fa[0] - fb[0]) / (2 * e), (fa[1] - fb[1]) / (2 * e), (fa[2] - fb[2]) / (2 * e)]; };
    const J = [d(0), d(1), d(2)]; m.set(J[0][0], J[1][0], J[2][0], J[0][1], J[1][1], J[2][1], J[0][2], J[1][2], J[2][2]).invert().transpose();
    pos.set(female(x, y, z), q); n.set(o.nor[q], o.nor[q + 1], o.nor[q + 2]).applyMatrix3(m).normalize(); nor.set([n.x, n.y, n.z], q); }
  return { ...o, pos, nor }; };

// The nerves of the hands and feet (right side): where they come in at the wrist or ankle (roots), then along each finger or
// toe, from knuckle to tip. Read off the model's own bones once. at: which root a finger's nerves come from.
const ray = (at, ...points) => Object.assign(points, { at });
const RAYS = [
  { isFoot: 0, wide: 0.0042, roots: [[[0.279, 0.03, 0.008], [0.281, -0.008, 0.019]], [[0.262, 0.03, 0.012], [0.262, -0.01, 0.024]]], rays: [
    ray(0, [0.304, -0.022, 0.029], [0.3315, -0.0465, 0.0445], [0.3432, -0.0732, 0.0585], [0.3516, -0.0934, 0.0711]),
    ray(0, [0.293, -0.032, 0.023], [0.3135, -0.092, 0.0355], [0.3265, -0.129, 0.0535], [0.3345, -0.1457, 0.072], [0.3362, -0.1566, 0.0865]),
    ray(0, [0.282, -0.034, 0.02], [0.2905, -0.0905, 0.0355], [0.2973, -0.1315, 0.0615], [0.3012, -0.156, 0.081], [0.303, -0.1659, 0.0962]),
    ray(1, [0.271, -0.034, 0.021], [0.2695, -0.086, 0.035], [0.2712, -0.1255, 0.059], [0.2725, -0.1475, 0.0805], [0.273, -0.1539, 0.0952]),
    ray(1, [0.261, -0.032, 0.025], [0.2517, -0.079, 0.0385], [0.2468, -0.111, 0.0568], [0.2435, -0.129, 0.0705], [0.2427, -0.1407, 0.082])] },
  { isFoot: 1, wide: 0.0036, roots: [[[0.085, -0.79, -0.004], [0.088, -0.835, 0.014]]], rays: [
    ray(0, [0.0765, -0.853, 0.031], [0.0715, -0.88, 0.0795], [0.0855, -0.8875, 0.112], [0.0895, -0.8915, 0.134]),
    ray(0, [0.093, -0.85, 0.028], [0.0975, -0.879, 0.0805], [0.1052, -0.8875, 0.112], [0.1098, -0.892, 0.1398]),
    ray(0, [0.103, -0.856, 0.026], [0.113, -0.882, 0.0755], [0.1212, -0.889, 0.1055], [0.1273, -0.893, 0.1318]),
    ray(0, [0.109, -0.862, 0.02], [0.1243, -0.884, 0.067], [0.1356, -0.89, 0.093], [0.141, -0.893, 0.1171]),
    ray(0, [0.116, -0.868, 0.008], [0.138, -0.886, 0.054], [0.1493, -0.8915, 0.0815], [0.1518, -0.894, 0.0965])] }];

let assets = null;
const breathe = () => new Promise((go) => setTimeout(go, 0));
const readModel = () => fetch(MODEL_URL).then((r) => { if (!r.ok) throw new Error('body3d: model ' + r.status); return r.arrayBuffer(); });
const loadAssets = () => assets || (assets = (async () => {
  // The whole body is put together on a background thread (this same file as a worker, see the end): the model itself
  // and every other shape (a woman's figure, the slimmer ones of weaker lifters), a few hundred ms of work each, so the
  // screen never waits for it; a body is drawn once its shape has arrived. Without workers it's built here, a step at a time.
  const shapes = new Map(), asked = new Map();
  let worker = null;
  try { worker = new Worker(new URL(import.meta.url), { type: 'module' }); } catch { worker = null; }
  let THREE = null;
  const unpack = (d) => { const geo = new THREE.BufferGeometry(), [x0, y0, z0, x1, y1, z1, x, y, z, r] = d.around;
    for (const [name, array, size] of d.attrs) geo.setAttribute(name, new THREE.BufferAttribute(array, size));
    geo.setIndex(new THREE.BufferAttribute(d.index, 1)); geo.boundingBox = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), r);
    Object.assign(geo.userData, d.user); geo.userData.grp = geo.getAttribute('aGroup').array; return rested(geo); };
  if (worker) { worker.onmessage = ({ data }) => { const job = asked.get(data.key); if (!job) return;
      if (data.error) { asked.delete(data.key); worker = null; job.fail(); return; }
      job.done(data); };
    worker.onerror = () => { worker = null; for (const [key, job] of asked) { asked.delete(key); job.fail(); } }; }
  const ask = (key, more) => new Promise((done, fail) => { asked.set(key, { done, fail }); worker.postMessage({ key, rich: RICH, ...more }); });
  const plain = worker ? ask('plain', { plain: true }).catch(() => null) : Promise.resolve(null);
  THREE = await import(THREE_URL);
  const made = await plain;
  let parts = null, muscleGeo, ctxGeo, tall;
  const readParts = async () => { parts ||= parseGlb(THREE, await readModel()); };
  if (made) { ctxGeo = unpack(made.ctx); muscleGeo = unpack(made.muscle); tall = ctxGeo.boundingBox.max.y - ctxGeo.boundingBox.min.y; }
  else {
    // A breath between the heavy steps, so the page stays smooth while the body is built in the background.
    await readParts(); await breathe();
    ctxGeo = merge(THREE, parts.filter((o) => /context/.test(o.name))); tall = ctxGeo.boundingBox.max.y - ctxGeo.boundingBox.min.y; // the skin runs head to feet
    await breathe();
    muscleGeo = merge(THREE, parts.filter((o) => !/context/.test(o.name)), tall * 0.022);
  }
  await breathe();
  const box = muscleGeo.boundingBox.clone().union(ctxGeo.boundingBox);
  const keyOf = (s, isFem) => (s ? `${s.a},${s.t},${isFem ? 1 : 0}` : isFem ? 'F' : '');
  const buildHere = async (key, s, isFem) => { await readParts(); const sl = s ? slimAt(s.a, s.t) : null, fn = sl ? (isFem ? (x, y, z) => FEMALE(...sl(x, y, z)) : sl) : FEMALE, sp = parts.map((o) => femalePart(THREE, o, fn));
    shapes.set(key, { muscleGeo: merge(THREE, sp.filter((o) => !/context/.test(o.name)), tall * 0.022), ctxGeo: merge(THREE, sp.filter((o) => /context/.test(o.name))) }); };
  // The geometry for this body if it's ready (the plain body always is), else null.
  const geoFor = (s, isFem) => { const key = keyOf(s, isFem); return key ? shapes.get(key) || null : { muscleGeo, ctxGeo }; };
  const coming = new Map();
  // Ask for a body's shape; resolves when it can be drawn.
  const want = (s, isFem) => { const key = keyOf(s, isFem); if (!key || shapes.has(key)) return Promise.resolve();
    if (coming.has(key)) return coming.get(key);
    const job = (worker ? ask(key, { shape: s, fem: isFem, tall }).then((data) => { shapes.set(key, { muscleGeo: unpack(data.muscle), ctxGeo: unpack(data.ctx) }); }) : Promise.reject()).catch(() => buildHere(key, s, isFem));
    coming.set(key, job); return job; };
  return { THREE, muscleGeo, ctxGeo, geoFor, want, box, center: box.getCenter(new THREE.Vector3()), height: box.max.y - box.min.y };
})().catch((e) => { assets = null; throw e; }));

// ---------- shaders (look F from the lab, bulk per muscle group) ----------

const NOISE = `
float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
const VARY = 'varying vec3 vP; varying vec3 vON; varying vec4 vApex; varying vec3 vA; varying vec3 vE1; varying vec3 vE2; varying vec3 vCol; varying vec3 vShade; varying vec2 vDef; varying float vFade; varying vec2 vGrow; varying float vOwn; varying vec4 vPrev; varying float vFin; varying float vMet;';
const V_PARS = `
  attribute vec3 aRest; attribute vec3 aRestN; attribute vec4 aApex; attribute vec3 aAxis; attribute vec2 aNear; attribute float aGroup; attribute float aO; attribute float aEnd;
  uniform float uFlesh; uniform float uGrowDir; uniform vec3 uPal[16]; uniform float uBulk[16]; uniform vec4 uSel; uniform vec3 uClay; uniform vec3 uPlain; uniform float uBook; uniform float uPick[16]; uniform float uPickOn; attribute float aLift; uniform vec3 uPrev[16]; uniform float uPrevOn[16]; uniform float uGrowOn[16]; uniform float uGrowLo[16]; uniform float uGrowHi[16]; uniform float uGrowT; uniform float uGrowK; uniform float uFin[16]; uniform float uMet[16];
  ${VARY}`;
// Bulk. A muscle moves out along its normals by its own amount. Where it meets or lies over a muscle of another
// group, both move by the average of the two, so neighbours of different sizes meet without a step. The belly
// moves most and the creases between muscles (dark in the baked shade) least, so growing never fills them in and
// the detail stays. The ends stay near the bone unless they lie under another muscle's belly (aLift).
const V_BODY = `
  float sa = (1.0 - step(0.5, abs(aGroup - uSel.x))) * uSel.y, sb = (1.0 - step(0.5, abs(aGroup - uSel.z))) * uSel.w;
  int gi = int(aGroup + 0.5); float sel = max(max(sa, sb), uPick[gi] * uPickOn * (1.0 - max(uSel.y, uSel.w))), anySel = max(max(uSel.y, uSel.w), uPickOn);
  // A tapped muscle alone stays solid: the see-through view's solid muscles step back while one is tapped (Marcus, 29 Nov).
  // The picked muscle keeps the colour it has (its level, its recovery). With the drawing on (uBook) the rest of
  // the body fades out and the drawing shows instead; without it (a row of many) the rest fades towards plain.
  // A muscle with no colour is picked in clay; with the whole anatomy on it stays plain (uFlesh).
  vec3 own = uPal[gi]; vec3 picked = distance(own, uPlain) < 0.02 ? mix(uClay, own, uFlesh * (1.0 - max(sa, sb))) : own;
  vCol = mix(mix(own, uPlain, 0.82 * anySel * (1.0 - uBook)), picked, sel);
  vP = aRest; vON = aRestN; vApex = aApex; vA = aAxis; vShade = vec3(aO, aEnd, sel); vFade = anySel * (1.0 - sel);
  vDef = vec2(1.0, step(0.5, abs(aGroup - 1.0)));
  // The inside of a muscle has the muscle's own colour: first the abs, then the chest, where a fold by the armpit turned its inside out into a
  // dark slit (Marcus, 2 Jan: "slight slit in the left chest black line fix"), now all: the plain inside stood as dark dots along every edge
  // ("i want best posibel"). Not the traps and the upper back (4, 5): the pale tendon between them is seen through their gap.
  vOwn = step(0.5, aGroup) * step(0.6, abs(aGroup - 4.5));
  // The forearms (group 9): their colour fades to the hand's over the 3 cm below the wrist crease.
  vCol = mix(vCol, mix(uPal[0], vCol, smoothstep(${(WRIST - 0.03).toFixed(3)}, ${(WRIST + 0.004).toFixed(3)}, aRest.y)), 1.0 - step(0.5, abs(aGroup - 9.0)));
  // Building a muscle up (level-up). x: this muscle is being built, y: how far up the muscle this point is (0 its
  // lowest point, 1 its top).
  float growY = clamp((aRest.y - uGrowLo[gi]) / max(1e-4, uGrowHi[gi] - uGrowLo[gi]), 0.0, 0.999);
  // A whole-body paint (Aura's drop) starts from the feet (0), the head (1) or out from hand height (2).
  growY = uGrowDir < 0.5 ? growY : uGrowDir < 1.5 ? 0.999 - growY : clamp(abs(growY - 0.45) / 0.55, 0.0, 0.999);
  vGrow = vec2(uGrowOn[gi], growY);
  /* The metal is there from the first frame to the last (Marcus, 27 Dec: "never this yellow weird looking color for a second"):
     while a muscle is built, fades or steps back it keeps its shine. Only in a row of many, where the ones stepping back
     turn plain, does it go, together with the colour. uMet: the share of it while colours glide into others (setPeople). */
  vFin = uFin[gi]; vMet = uMet[gi] * (1.0 - (1.0 - uBook) * vFade * vFade);
  /* The mend (mMend), every Elite muscle (Marcus, 29 Dec: "Yes, on all of them"): the insides seen through a gap take the muscle's own colour and
     an edge looking away no longer turns plain white; the mirror stays. vOwn below 0, only Elite forearms (Marcus, 28 Dec: "it looks
     a bit broken"): thin strands, over which the dark floor of the studio broke in hard patches, so their polish is softer (mSoft). */
  vOwn -= 2.0 * (1.0 - step(0.5, abs(aGroup - 9.0))) * step(1.5, vFin) * step(vFin, 2.5) * vMet;
  vPrev = vec4(uPrev[gi], uPrevOn[gi]); /* a colour this muscle keeps above a body paint's edge (the clay of the day's muscles) */
  vec3 fr = abs(aAxis.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0); vE1 = normalize(cross(aAxis, fr)); vE2 = cross(aAxis, vE1);
  float bulk = mix(uBulk[gi], uBulk[int(aNear.x + 0.5)], aNear.y);
  transformed += normal * bulk * aLift * mix(0.15, 1.15, smoothstep(0.3, 0.85, aO)) * step(0.5, aGroup);
  transformed += normal * uGrowK * 0.005 * vGrow.x * exp(-pow((vGrow.y - uGrowT) / 0.16, 2.0)) * aLift; // a soft swell travels with the edge`;
// Fibre lines: where planes through the muscle's fan point cut its surface, so they run towards that point; two
// plane families, each used where it crosses the surface cleanly. As the fan widens new lines fade in between the
// old ones. Where lines would sit closer than the screen can draw they melt into their own average (no moire).
const F_PARS = `
  uniform float uAlpha; uniform vec3 uClay; uniform float uShine; uniform float uGrowPlain; uniform float uFreq; uniform vec4 uP; uniform vec4 uQ; uniform vec3 uPlain; uniform float uBook; uniform float uXr; uniform float uGrowT; uniform float uGrowN; uniform float uGrowS;
  ${VARY}
  ${NOISE}
  ${METAL}
  float fibreFam(float u, float sc, float kf){
    float x = u * sc; float aa = fwidth(u) * sc + 1e-4; float melt = smoothstep(0.3, 0.62, aa);
    return mix(mix(cos(6.2832 * x), cos(12.5664 * x), kf) * 0.5 + 0.5, 0.5, melt); }
  float fibre(vec3 on){
    vec3 q = vP - vApex.xyz; float ra = max(dot(q, vA), 1e-4);
    float k = log2(ra / vApex.w), k0 = floor(k), sc = uFreq * vApex.w * exp2(k0);
    float wob = ((n3(vP * 30.0) - 0.5) * 0.5 + (n3(vP * 7.0) - 0.5) * 1.1) / (uFreq * vApex.w);
    float a1 = dot(on, normalize(cross(q, vE2))), a2 = dot(on, normalize(cross(q, vE1)));
    a1 = 1.0 - a1 * a1; a2 = 1.0 - a2 * a2; a1 *= a1; a2 *= a2; a1 *= a1; a2 *= a2;
    return (a1 * fibreFam(dot(q, vE1) / ra + wob, sc, k - k0) + a2 * fibreFam(dot(q, vE2) / ra + wob, sc, k - k0)) / (a1 + a2 + 1e-5); }`;

// The Book drawing (lab look H), shown while a muscle is picked: nothing filled in, every muscle only fine ink lines
// along its fibres, thicker in the shade, plus a contour, so you look through the body. The nearest surface is
// drawn at full strength; the surfaces behind show through between the lines, fainter the further back. Muscles
// with a colour take it as line colour and a light wash. The picked muscle is left out (it is drawn solid on top).
const L_VARY = 'varying vec3 vP; varying vec3 vON; varying vec4 vApex; varying vec3 vA; varying vec3 vE1; varying vec3 vE2; varying vec4 vTint; varying vec3 vShade;';
const L_V = `
  attribute vec3 aRest; attribute vec3 aRestN; attribute vec4 aApex; attribute vec3 aAxis; attribute float aGroup; attribute float aO; attribute float aEnd;
  uniform float uFlesh; uniform vec3 uPal[16]; uniform float uHas[16]; uniform vec4 uSel; uniform vec3 uClay; uniform vec3 uPlain; uniform float uPick[16]; uniform float uPickOn;
  ${L_VARY} varying vec3 vN; varying float vZ;
  void main(){
    float sa = (1.0 - step(0.5, abs(aGroup - uSel.x))) * uSel.y, sb = (1.0 - step(0.5, abs(aGroup - uSel.z))) * uSel.w;
    int gi = int(aGroup + 0.5); float sel = max(max(sa, sb), uPick[gi] * uPickOn * (1.0 - max(uSel.y, uSel.w))), anySel = max(max(uSel.y, uSel.w), uPickOn);
    vec3 own = uPal[gi], picked = uHas[gi] > 0.5 ? own : mix(uClay, own, uFlesh * (1.0 - max(sa, sb)));
    vTint = vec4(mix(own, picked, sel), mix(uHas[gi] * (1.0 - 0.6 * anySel), 1.0, sel));
    vP = aRest; vON = aRestN; vApex = aApex; vA = aAxis; vShade = vec3(aO, aEnd * step(0.5, abs(aGroup - 1.0)), sel);
    vec3 fr = abs(aAxis.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0); vE1 = normalize(cross(aAxis, fr)); vE2 = cross(aAxis, vE1);
    vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`;
const L_F = `
  uniform float uFreq; uniform float uFade; uniform float uFibre; uniform float uGhost; uniform vec2 uDepth; uniform vec3 uInk;
  ${L_VARY} varying vec3 vN; varying float vZ;
  ${NOISE}
  vec2 fibreFam(float u, float sc, float kf, float w){
    float x = u * sc; float aa = fwidth(u) * sc + 1e-4; float melt = smoothstep(0.3, 0.62, aa);
    float soft = mix(cos(6.2832 * x), cos(12.5664 * x), kf) * 0.5 + 0.5;
    float t0 = abs(fract(x + 0.5) - 0.5), t1 = abs(fract(x) - 0.5), w1 = w * kf;
    float crisp = max(1.0 - smoothstep(w - aa, w + aa, t0), (1.0 - smoothstep(w1 - aa, w1 + aa, t1)) * smoothstep(0.0, 0.2, kf));
    return vec2(mix(soft, 0.5, melt), mix(crisp, min(1.0, 2.0 * w * (1.0 + kf)), melt)); }
  vec2 fibre(vec3 on, float w){
    vec3 q = vP - vApex.xyz; float ra = max(dot(q, vA), 1e-4);
    float k = log2(ra / vApex.w), k0 = floor(k), sc = uFreq * vApex.w * exp2(k0);
    float wob = ((n3(vP * 30.0) - 0.5) * 0.5 + (n3(vP * 7.0) - 0.5) * 1.1) / (uFreq * vApex.w);
    float a1 = dot(on, normalize(cross(q, vE2))), a2 = dot(on, normalize(cross(q, vE1)));
    a1 = 1.0 - a1 * a1; a2 = 1.0 - a2 * a2; a1 *= a1; a2 *= a2; a1 *= a1; a2 *= a2;
    return (a1 * fibreFam(dot(q, vE1) / ra + wob, sc, k - k0, w) + a2 * fibreFam(dot(q, vE2) / ra + wob, sc, k - k0, w)) / (a1 + a2 + 1e-5); }
  void main(){
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    float lit = dot(n, normalize(vec3(-0.42, 0.55, 0.72))) * 0.5 + 0.5;
    float dark = 1.0 - clamp(lit * mix(1.0, vShade.x, 0.85) * 1.12 - pow(1.0 - clamp(n.z, 0.0, 1.0), 2.6) * 0.3, 0.0, 1.0);
    float tend = smoothstep(0.62, 0.98, vShade.y) * uFibre; float tint = vTint.a * (1.0 - 0.6 * tend);
    vec3 ink = mix(uInk, vTint.rgb * mix(0.62, 0.8, vShade.z), tint);
    float l = 0.0;
    if (uFibre > 0.0) { float wid = (0.045 + 0.13 * smoothstep(0.15, 0.95, dark)) * (0.6 + 0.8 * n3(vP * vec3(90.0, 26.0, 90.0)));
      l = fibre(normalize(vON), wid).y * (1.0 - 0.75 * tend); }
    vec3 col; float a;
    if (uGhost > 0.0) {
      float edge = 1.0 - smoothstep(0.6, 1.6, n.z / (fwidth(n.z) + 1e-4));
      float far = clamp((vZ - uDepth.x + uDepth.y) / (2.0 * uDepth.y), 0.0, 1.0);
      col = ink; a = (l * 0.6 + edge * 0.8 * (1.0 - l * 0.6)) * mix(0.17, 0.035, far);
    } else {
      float wash = tint * (0.2 + 0.2 * dark + 0.3 * vShade.z) + (1.0 - uFibre) * 0.1 * smoothstep(0.25, 0.9, dark);
      float la = l * (0.42 + 0.22 * tint + 0.3 * dark);
      a = la + wash * (1.0 - la); col = mix(mix(uInk, vTint.rgb, min(1.0, tint * 3.0 + uFibre)), ink, la / max(a, 1e-4));
    }
    gl_FragColor = vec4(col, a * uFade * (1.0 - vShade.z));
    #include <colorspace_fragment>
  }`;
// The breast lies on the pec as a separate soft form in skin colour (the pec keeps its own shape), see-through
// in the middle and a little clearer at its edge, so the chest's colour still shows, as anatomy books draw it.
const breastGeo = (THREE) => { const g = new THREE.SphereGeometry(1, 40, 28), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { p.setZ(i, p.getZ(i) * (1 - 0.55 * y)); p.setY(i, y * 1.35); } } // teardrop: the top slopes into the chest
  g.computeVertexNormals(); return g; };

// ---------- the view ----------

// Calm (Marcus, 30 Nov: the Mac app used 18% CPU sitting in the background): the page says when nobody is using it
// (window in the background, or no touch for a while) and every body stops its idle spin, so nothing is drawn until
// something changes. Animations you started (a build, Aura) still play to the end.
const calm = { on: false };
if (typeof document !== 'undefined') document.addEventListener('exodiacalm', (event) => { calm.on = Boolean(event.detail); });
export async function createBodyView({ onPick, onRest, onBrain, onExpand, onCollapse, onLost, onWho, onRow, onMiss, names, look, sizing, info, onOpen, covered, stay, story } = {}) {
  const strong = sizing === 'strong';
  const avgOf = (p, keys) => { const ls = keys.map((g) => (p.muscles || {})[g]?.level).filter((l) => l > 0); return ls.length ? ls.reduce((a, b) => a + b, 0) / ls.length : 0; };
  // Which shape someone stands in (see SHAPES), in quarter steps so only a few shapes are ever built.
  const shapeOf = (p, all) => { const arms = avgOf(p, ['shoulders', 'rearDelts', 'biceps', 'triceps', 'forearms']) || all, q = (v) => Math.round(Math.min(1, Math.max(0, v)) * 4) / 4;
    const a = all > 0 ? q((4 - arms) / 3) : 0, t = all > 0 ? q(2 - all) : 0; return a || t ? { a, t } : null; };
  // Fail before downloading anything when the browser has no WebGL 2 (three 0.170 needs it).
  { const probe = document.createElement('canvas'); const gl = probe.getContext('webgl2'); if (!gl) throw new Error('body3d: no WebGL'); const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }
  const { THREE, muscleGeo, ctxGeo, geoFor, want, center, height } = await loadAssets();
  const LABEL = { ...NAMES, ...(names || {}) }, LOOK = LOOKS[look] || LOOKS.R;

  const canvas = document.createElement('canvas'); canvas.className = 'body3dCanvas'; canvas.setAttribute('aria-hidden', 'true');
  const ua = navigator.userAgent || '';
  const weak = /Android/i.test(ua) && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
  const DPR = Math.min(weak ? 1.5 : 2, window.devicePixelRatio || 1);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { throw new Error('body3d: no WebGL'); }
  // Opened, a figure is drawn at the screen's full sharpness (up to 3); in the page it stays at 2 to save work.
  const DPR_OPEN = weak ? DPR : Math.min(3, window.devicePixelRatio || 1); let pr = DPR, asked = DPR;
  renderer.setPixelRatio(DPR); renderer.setScissorTest(true); renderer.autoClear = false; renderer.info.autoReset = false; renderer.setClearColor(0x000000, 0);

  // Overlay for the open view: the same canvas moves in here and covers the screen.
  const over = document.createElement('div'); over.className = 'body3dOver';
  over.innerHTML = '<button type="button" class="body3dWho"></button><button type="button" class="body3dClose" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l12 12M15 3L3 15"/></svg></button><div class="body3dName"></div>';
  const whoEl = over.querySelector('.body3dWho'), nameEl = over.querySelector('.body3dName'), closeEl = over.querySelector('.body3dClose');

  // One scene, drawn once per person with that person's colours and bulk as uniforms.
  const plainC = new THREE.Color(PLAIN);
  const U = { uFlesh: { value: 0 }, uPal: { value: Array.from({ length: 16 }, () => plainC) }, uBulk: { value: new Array(16).fill(0) }, uBook: { value: 0 }, uXr: { value: 0 }, uPick: { value: new Array(16).fill(0) }, uPickOn: { value: 0 }, uSel: { value: new THREE.Vector4(-1, 0, -1, 0) },
    uGilt: GILT, uClay: { value: new THREE.Color(CLAY) }, uPlain: { value: plainC }, uFreq: { value: 300 }, uGrowOn: { value: new Array(16).fill(0) }, uGrowLo: { value: new Array(16).fill(0) }, uGrowHi: { value: new Array(16).fill(1) }, uGrowT: { value: 2 }, uGrowN: { value: 24 }, uShine: { value: 1 }, uGrowPlain: { value: 0 }, uGrowDir: { value: 0 }, uGrowS: { value: -1 }, uGrowK: { value: 0 }, uAlpha: { value: 1 }, uFin: { value: new Array(16).fill(0) }, uMet: { value: new Array(16).fill(1) }, uPrev: { value: Array.from({ length: 16 }, () => new THREE.Color(CLAY)) }, uPrevOn: { value: new Array(16).fill(0) },
    uP: { value: new THREE.Vector4(LOOK.groove, LOOK.bump, LOOK.crease, LOOK.sheen) }, uQ: { value: new THREE.Vector4(1, LOOK.warm, LOOK.tendon, 0) } };
  // Transparent so that, with the drawing on, every muscle but the picked one can fade away (one pass, not two).
  // The x-ray copy draws the picked muscle where other muscles cover it, clearly, over the drawing, so turning the
  // body you still see all of it through the front (a back muscle from the front); only a touch lighter than where
  // it's in plain view, so you can tell which side it's on.
  const mkMuscle = (xray, still, odd) => { const m = new THREE.MeshLambertMaterial({ transparent: true }); m.forceSinglePass = true;
    if (xray) { m.defines = { XRAY: '' }; m.depthFunc = THREE.GreaterDepth; m.depthWrite = false; m.side = THREE.FrontSide; } // only the side facing you: both sides broke into grey and colour patches
    if (still) { m.defines = { ...m.defines, STILL: '' }; if (!xray) m.blending = THREE.NoBlending; } // see stillMats
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U);
    s.vertexShader = V_PARS + '\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + V_BODY);
    s.fragmentShader = `${odd ? '#undef DOUBLE_SIDED\n' : ''}#define GONE ${still ? 'diffuseColor.a = 0.0' : 'discard'}\n${F_PARS}\n` + s.fragmentShader
      .replace('#include <color_fragment>', `diffuseColor.rgb = vCol;
        // Building up: only the slices under the edge exist yet; the newest ones are lit and their seams show.
        float growGlow = 0.0, growSeam = 0.0;
        // Aura's builds (uGrowPlain): what isn't built yet is the plain body, and the colour flows up over it. A
        // level-up instead has nothing above the edge yet.
        bool keep = vPrev.w > 0.5 && floor(vGrow.y * uGrowN) / uGrowN >= uGrowT; /* not reached yet by the strength paint: stays clay, solid */
        if (keep) diffuseColor.rgb = vPrev.rgb;
        else if (vGrow.x > 1.5) { if (uGrowPlain > 0.5) diffuseColor.rgb = uPlain; else GONE; }
        else if (vGrow.x > 0.5 && floor(vGrow.y * uGrowN) / uGrowN >= uGrowT) { if (uGrowPlain > 0.5) diffuseColor.rgb = uPlain; else GONE; }
        else if (vGrow.x > 0.5) {
          float gd = uGrowT - vGrow.y; growGlow = (1.0 - smoothstep(0.0, 0.09, gd)) * smoothstep(0.0, 0.12, 1.0 - uGrowT);
          growSeam = uGrowN > 100.0 ? 0.0 : smoothstep(0.36, 0.5, abs(fract(vGrow.y * uGrowN) - 0.5)) * (1.0 - smoothstep(0.05, 0.4, gd)); } // a whole-body sweep's 240 slices drew fine horizontal lines over the quads
        #ifdef XRAY
          float built = vGrow.x > 0.5 && vGrow.x < 1.5 && floor(vGrow.y * uGrowN) / uGrowN < uGrowT ? 1.0 : 0.0; /* the inner parts seen through the body fill in with the build, not at its end */
          diffuseColor.a = 0.82 * uXr * max(step(0.5, vShade.z), max(built, keep ? 1.0 : 0.0));
          #ifndef STILL
          if (diffuseColor.a < 0.01) discard;
          if (uAlpha < 0.999 && fract(sin(dot(floor(gl_FragCoord.xy / 1.5), vec2(12.9898, 78.233))) * 43758.5453) > uAlpha) discard; /* the inner parts go to dust and form with the body, grain by grain (Marcus, 30 Nov: the traps stood out in the dust) */
          #endif
        #else
          bool ahead = vGrow.x > 0.5 && vGrow.x < 1.5 && floor(vGrow.y * uGrowN) / uGrowN >= uGrowT; /* above the edge of a build that leaves the rest plain */
          diffuseColor.a = keep || (vGrow.x > 0.5 && vGrow.x < 1.5 && !(ahead && uGrowPlain > 0.5)) ? 1.0 : 1.0 - uBook * vFade;
          #ifndef STILL
          if (diffuseColor.a < 0.01) discard; /* solid only where built: the rest stays see-through like the body, never a white muscle under the orange */
          if (uAlpha < 0.999 && fract(sin(dot(floor(gl_FragCoord.xy / 1.5), vec2(12.9898, 78.233))) * 43758.5453) > uAlpha) discard; /* forming after the dust: a fine grain of pixels fills in, never a pale see-through flash */
          #endif
        #endif
        // Where the model has a gap (the tendon diamond between the traps), the inside shows as pale tendon.
        #ifndef XRAY
          // A muscle still waiting for its turn in a build is plain inside too (its inside showed faint orange through the body).
          bool waiting = uGrowPlain > 0.5 && (vGrow.x > 1.5 || (vGrow.x > 0.5 && floor(vGrow.y * uGrowN) / uGrowN >= uGrowT));
          if (!gl_FrontFacing) diffuseColor.rgb = keep ? vPrev.rgb : mix(uPlain * 0.97, vCol, waiting ? 0.0 : max(abs(vOwn), vFin > 1.5 && vFin < 2.5 ? vMet : 0.0)); // through a gap between two abs sheets you see abs, not pale specks
        #endif
        float tend = smoothstep(0.45, 0.95, vShade.y) * vDef.y; float fAmt = (1.0 - 0.85 * tend) * uQ.x * vDef.x * (1.0 - 0.6 * vFade); float fG = fibre(normalize(vON));
        diffuseColor.rgb = mix(diffuseColor.rgb, uPlain * 1.04, tend * uQ.z);
        diffuseColor.rgb *= 1.0 - uP.x * fG * fAmt * step(vFin, 2.5);
        if (vFin > 2.5) { /* PRANK, delete after 12 Dec 2026: stone (granite grain, speckles, thin cracks) */
          float g1 = n3(vP * 90.0), g2 = n3(vP * 260.0), g3 = n3(vP * 22.0); float crack = smoothstep(0.035, 0.0, abs(n3(vP * 34.0 + 3.1) - 0.5)) * 0.7;
          diffuseColor.rgb *= (0.78 + 0.3 * g3) * (0.88 + 0.22 * g1) * (1.0 - 0.28 * step(0.82, g2)) * (1.0 - crack);
          diffuseColor.rgb += 0.1 * step(0.93, g2); }
        diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.16 * growSeam), mix(vec3(1.0, 0.98, 0.94), uClay, 0.65), 0.5 * growGlow);`) // the building edge glows Exodia orange (Marcus, 28 Nov)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float hgt = vFin > 2.5 ? (n3(vP * 90.0) * 0.6 + n3(vP * 240.0) * 0.4 - 0.5) * 0.0012 : -fG * fAmt * uP.y * 0.0007; /* stone: rough grain (PRANK, delete after 12 Dec 2026) */ vec2 dH = vec2(dFdx(hgt), dFdy(hgt));
          vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`)
      .replace('#include <opaque_fragment>', `
        float met = vFin > 0.5 && vFin < 2.5 && !(keep && vPrev.w > 1.5) ? vMet : 0.0; /* the level under Elite is no metal yet */ vec3 eye = normalize(vViewPosition);
        if (met > 0.0) { mSoft = max(-vOwn, 0.0); mMend = vFin > 1.5 ? met : 0.0; vec3 mn = !gl_FrontFacing && mMend > 0.0 && dot(normal, eye) < 0.0 ? -normal : normal; outgoingLight = mix(outgoingLight, metalLook(diffuseColor.rgb, outgoingLight / max(diffuseColor.rgb, vec3(0.03)), mn, eye, vFin), met); }
        outgoingLight *= mix(vec3(1.0), mix(vec3(0.5), vec3(0.66, 0.42, 0.37), uQ.y), clamp((1.0 - vShade.x) * 1.5 * vDef.x, 0.0, 1.0) * uP.z * (1.0 - 0.85 * tend));
        vec3 hv = normalize(normalize(vec3(2.0, 3.0, 4.0)) + eye);
        outgoingLight += vec3(1.0, 0.97, 0.93) * pow(max(dot(normal, hv), 0.0), 26.0) * uP.w * (1.0 + met * (0.6 + 0.6 * step(1.5, vFin)) - 0.4 * step(2.5, vFin)); /* stone: no shine */
        outgoingLight += mix(vec3(1.0, 0.97, 0.93), uClay, 0.7) * (0.3 * uShine * exp(-pow((vGrow.y - uGrowS) / (0.07 * sqrt(uShine)), 2.0)) + 0.25 * growGlow) * vGrow.x; // the shimmer that runs over it once
        #include <opaque_fragment>`); };
    m.customProgramCacheKey = () => 'body3dMuscle' + Boolean(xray) + Boolean(still) + Boolean(odd); return m; };
  const muscleMat = mkMuscle(false);
  const ctxMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true }); ctxMat.forceSinglePass = true;
  // The Exodia mark on the head (person.head: 'blue' with Exodia, 'clay' when all Advanced). The head takes the
  // logo's own colours: its fill all over, and the hand drawn in the logo's lighter line colour, with the eye on
  // the face and the plain hand on the back of the head, as the flat figure had it.
  const HEADS = {}, readHeads = () => Object.assign(HEADS, { blue: [theme('--levelElite', '#E6D1A3'), theme('--bodyHeadBlueLight', '#F6EFDF')], clay: [theme('--levelAdvanced', '#C96442'), theme('--bodyHeadClayLight', '#F2B594')] }); readHeads(); // the level colours themselves, so the body is one colour with Elite or Advanced muscles
  // headMark 'crest' (lab, the better mark): the real logo at full sharpness, laid round the head's own curve
  // (measured as angles from the middle of the head, so it does not stretch at the sides): on the forehead with
  // the eye, on the back of the head without it. The hand is a shade deeper than the head and its lines stand up
  // from the surface, so the head's own light and shadow run over them.
  const CREST = { front: 0.56, back: 0.3, span: 1.2 }; // how far up the forehead / the back it looks, and its width in radians
  const HU = { uHead: { value: 0 }, uHeadFill: { value: new THREE.Color() }, uHeadLine: { value: new THREE.Color() }, uHeadBox: { value: new THREE.Vector4() }, uHeadZ: { value: 0 }, tMark: { value: null }, tMarkBack: { value: null },
    uDissolve: { value: 1 }, uSkinC: { value: new THREE.Color(SKIN) }, uPlainC: { value: plainC }, uSkinFin: { value: 0 }, uPlainFin: { value: 0 }, uHeadFin: { value: 0 }, uHeadLook: { value: 0 }, uHeadC: { value: new THREE.Vector3() }, uCrest: { value: new THREE.Vector3(CREST.front, CREST.back, CREST.span) }, tCrest: { value: null } };
  let marks = null; const loadMarks = () => { if (marks) return; marks = true; const tl = new THREE.TextureLoader(), done = () => { dirty = true; kick(); };
    HU.tMark.value = tl.load('/hamsa-mask.png', done); HU.tMarkBack.value = tl.load('/hamsa-mask-back.png', done);
    HU.tCrest.value = tl.load('/hamsa-512.png', done); HU.tCrest.value.anisotropy = 8; };
  ctxMat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, HU, { uGilt: GILT });
    sh.vertexShader = 'attribute vec3 aRest; attribute vec3 aRestN; attribute float aHead; varying float vHead; varying vec3 vHP; varying vec3 vHN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHead = aHead; vHP = aRest; vHN = aRestN;');
    sh.fragmentShader = 'uniform float uDissolve; uniform float uHead; uniform vec3 uHeadFill; uniform vec3 uHeadLine; uniform vec4 uHeadBox; uniform float uHeadZ; uniform float uHeadFin; uniform sampler2D tMark; uniform sampler2D tMarkBack; uniform float uHeadLook; uniform vec3 uHeadC; uniform vec3 uCrest; uniform sampler2D tCrest; uniform vec3 uSkinC; uniform vec3 uPlainC; uniform float uSkinFin; uniform float uPlainFin; varying float vHead; varying vec3 vHP; varying vec3 vHN; float crestH = 0.0, ctxFin = 0.0;\n' + METAL + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(uPlainC, uSkinC, vColor.r); ctxFin = mix(uPlainFin, uSkinFin, step(0.5, vColor.r));
        if (uDissolve < 0.999 && fract(sin(dot(floor(gl_FragCoord.xy / 1.5), vec2(12.9898, 78.233))) * 43758.5453) > uDissolve) discard;
        if (uHead > 0.5) { // the whole body outside the muscles takes the colour (neck, hands, feet); the hand is drawn on the head only
          float front = step(uHeadZ, vHP.z);
          vec2 uv = vec2((vHP.x - uHeadBox.x) / uHeadBox.w * (front * 2.0 - 1.0), (vHP.y - uHeadBox.y) / uHeadBox.w) + 0.5; // the back is seen mirrored
          vec4 m = mix(texture2D(tMarkBack, uv), texture2D(tMark, uv), front);
          float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
          float line = smoothstep(0.18, 0.34, m.a) * (1.0 - smoothstep(0.62, 0.82, m.a)) * inside * smoothstep(0.25, 0.55, abs(normalize(vHN).z)) * uHeadBox.z * step(0.5, vHead); // not round the sides; z: the hand drawn or the colour alone
          diffuseColor.rgb = mix(uHeadFill, uHeadLine, line); ctxFin = uHeadFin; /* Elite's colour is metal here too, never flat */
          if (uHeadLook > 0.5) {
            vec3 d = normalize(vHP - uHeadC); float fr = step(0.0, d.z);
            vec3 f = normalize(vec3(0.0, mix(uCrest.y, uCrest.x, fr), fr * 2.0 - 1.0)), rt = normalize(cross(vec3(0.0, 1.0, 0.0), f)), up = cross(f, rt);
            vec2 t = vec2(dot(d, rt), dot(d, up)); vec2 cuv = t / max(length(t), 1e-5) * acos(clamp(dot(d, f), -1.0, 1.0)) / uCrest.z + 0.5;
            vec4 c = texture2D(tCrest, cuv); float box = step(0.0, cuv.x) * step(cuv.x, 1.0) * step(0.0, cuv.y) * step(cuv.y, 1.0) * step(0.5, vHead) * uHeadBox.z;
            float hand = smoothstep(0.3, 0.7, c.a) * box;
            float ln = smoothstep(0.56, 0.68, dot(c.rgb / max(c.a, 0.001), vec3(0.299, 0.587, 0.114))) * hand;
            ln *= 1.0 - (1.0 - fr) * (1.0 - smoothstep(0.9, 1.0, length((cuv - vec2(0.502, 0.298)) / vec2(0.232, 0.182)))); // no eye on the back
            crestH = ln; diffuseColor.rgb = mix(mix(uHeadFill, uHeadFill * 0.84, hand), uHeadLine, ln); } }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float hgt = crestH * 0.0016; vec2 dH = vec2(dFdx(hgt), dFdy(hgt)); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
          if (crestH > 0.0 || abs(dH.x) + abs(dH.y) > 0.0) normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2)); }`)
      .replace('#include <opaque_fragment>', `if (ctxFin > 0.5) outgoingLight = metalLook(diffuseColor.rgb, outgoingLight / max(diffuseColor.rgb, vec3(0.03)), normal, normalize(vViewPosition), ctxFin);
        #include <opaque_fragment>`); };
  ctxMat.customProgramCacheKey = () => 'body3dCtxHead';
  const BODY_LO = new Array(16).fill(center.y - height / 2), BODY_HI = new Array(16).fill(center.y + height / 2); // the whole figure, for a build from the feet
  const scene = new THREE.Scene(), pivot = new THREE.Group(), fig = new THREE.Group();
  fig.position.copy(center).negate(); pivot.add(fig); scene.add(pivot);
  /* The room behind the window (3D view only): faint lines on the floor, the walls and the back wall of a box whose
     open front is the figure's frame. Lines in a unit box (x, y -1..1, z 0..-1), stretched to each frame as it's drawn. */
  const room = (() => { const v = [], N = 8, line = (a, b) => v.push(...a, ...b);
    for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, d = -i / N;
      line([t, -1, -1], [t, 1, -1]); line([-1, t, -1], [1, t, -1]); /* back wall */
      line([t, -1, 0], [t, -1, -1]); line([t, 1, 0], [t, 1, -1]); line([-1, t, 0], [-1, t, -1]); line([1, t, 0], [1, t, -1]); /* floor, ceiling, sides: lines going back */
      line([-1, -1, d], [1, -1, d]); line([-1, 1, d], [1, 1, d]); line([-1, -1, d], [-1, 1, d]); line([1, -1, d], [1, 1, d]); } /* and across them */
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const ink = (getComputedStyle(document.documentElement).getPropertyValue('--text2') || '#6E6D68').trim() || '#6E6D68';
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new THREE.Color(ink) }, uA: { value: 0 } },
      vertexShader: 'varying float vD; void main(){ vD = -position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 uC; uniform float uA; varying float vD; void main(){ gl_FragColor = vec4(uC, uA * (0.55 - 0.35 * vD)); }' });
    const o = new THREE.LineSegments(g, m); o.visible = false; o.frustumCulled = false; o.renderOrder = -1; scene.add(o); return o; })();
  const muscle = new THREE.Mesh(muscleGeo, muscleMat), ctx = new THREE.Mesh(ctxGeo, ctxMat), grows = new THREE.Mesh(muscleGeo, muscleMat) /* the muscle that levels up, by itself */; grows.visible = false; fig.add(muscle, ctx, grows);
  /* what a finger or the mouse is looked up on: the same points with the first, coarser triangles (rounder), four times quicker under a moving mouse */
  const touched = new WeakMap(), touchMesh = new THREE.Mesh(muscleGeo, muscleMat); touchMesh.visible = false; fig.add(touchMesh);
  const touch = () => { const geo = muscle.geometry; if (!geo.userData.coarse) return muscle; let own = touched.get(geo);
    if (!own) { own = new THREE.BufferGeometry(); own.setAttribute('position', geo.getAttribute('position')); own.setIndex(new THREE.BufferAttribute(geo.userData.coarse, 1)); own.boundingSphere = geo.boundingSphere; own.boundingBox = geo.boundingBox; touched.set(geo, own); }
    touchMesh.geometry = own; touchMesh.material = muscle.material; return touchMesh; };
  // The dust a body forms from: a point on about every fourth corner of its muscles and the rest of it, each starting
  // somewhere in a loose cloud around the body and settling onto its place, from the feet up. One cloud per body shape.
  const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uGilt: GILT, uT: { value: 0 }, uSize: { value: 2 }, uStream: { value: 0 }, uSrc: { value: new THREE.Vector3() }, uArc: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uEdge: { value: 30 }, uInk: { value: new THREE.Color(theme('--text', '#1F1E1D')) }, uClay: { value: new THREE.Color(CLAY) }, uPal: { value: Array.from({ length: 16 }, () => new THREE.Color()) }, uHas: { value: new Array(16).fill(0) }, uFin: U.uFin, uMet: U.uMet },
    // Two ways in: a loose cloud round the body, or (uStream) a fast stream pouring from one small spot somewhere on
    // the screen and arcing onto the body, feet first.
    vertexShader: `attribute vec3 aFrom; attribute float aDelay; attribute float aG; uniform float uT; uniform float uSize; uniform float uStream; uniform vec3 uSrc; uniform float uArc; uniform vec3 uPal[16]; uniform float uHas[16]; uniform float uFin[16]; uniform float uMet[16]; uniform vec3 uInk; uniform vec3 uClay; varying float vA; varying vec3 vCol;
      ${METAL}
      void main() { float spread = mix(0.55, 0.72, uStream), k = clamp((uT - aDelay * spread) / (1.0 - spread), 0.0, 1.0); k = 1.0 - pow(1.0 - k, 3.0);
        vec3 from = mix(position + aFrom, uSrc + aFrom * 0.08, uStream);
        vec3 p = mix(from, position, k) + vec3(0.0, 1.0, 0.0) * sin(3.14159 * k) * uArc * uStream;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * (0.6 + 0.5 * fract(aDelay * 91.7));
        vA = smoothstep(0.0, 0.1, uT - aDelay * spread) * (1.0 - smoothstep(0.82, 1.0, uT));
        /* each grain in its muscle's level colour, softly (Marcus, 29 Nov); the rest ink with a few clay sparks */
        int g = int(aG + 0.5); float own = aG > 0.5 ? uHas[g] : 0.0; vCol = mix(mix(uInk, uClay, step(0.86, fract(aDelay * 53.3))), mix(uInk, uPal[g], 0.7), own);
        /* a grain of a metal muscle is metal: it catches the light where it lands (Marcus, 27 Dec: never flat yellow) */
        if (own > 0.5 && uFin[g] > 0.5 && uFin[g] < 2.5) vCol = mix(vCol, mix(uInk, pow(clamp(metalLook(uPal[g], vec3(0.85), normalize(normalMatrix * normal), normalize(-mv.xyz), uFin[g]), 0.0, 1.0), vec3(0.4545)), 0.85), uMet[g]); }`,
    fragmentShader: `uniform vec2 uRes; uniform float uEdge; varying float vA; varying vec3 vCol;
      void main() { vec2 c = gl_PointCoord - 0.5; float d = dot(c, c); if (d > 0.25) discard;
        vec2 f = gl_FragCoord.xy; float edge = smoothstep(0.0, uEdge, min(min(f.x, f.y), min(uRes.x - f.x, uRes.y - f.y))); /* no hard edge at the canvas border */
        gl_FragColor = vec4(vCol, vA * 0.55 * edge * (1.0 - d * 2.0)); }` });
  const dusts = new WeakMap(), dustAll = [];
  // Hand mode builds every body's dust and its shader ahead (Marcus, 29 Nov: closing the hands lagged a moment the first
  // time, while the dust was made), and again for anyone new, in a quiet moment.
  let dustCompiled = false;
  let dustWanted = true; /* always: Aura's first person forms from dust too, and must not wait for it (Marcus, 29 Nov) */
  const warmDust = () => { if (dead || !dustWanted) return; let made = false;
    for (const p of people) { const g = geoFor(p.shape, p.fem); if (g && !dusts.has(g.muscleGeo)) { dustFor(g.muscleGeo, g.ctxGeo); made = true; } }
    if ((made || !dustCompiled) && renderer && dustAll.length) { dustCompiled = true; const was = dustAll.map((d) => d.visible); dustAll.forEach((d) => (d.visible = true)); renderer.compile(scene, cam); dustAll.forEach((d, i) => (d.visible = was[i])); } };
  const warmSoon = () => { if (dustWanted) (window.requestIdleCallback || setTimeout)(warmDust); };
  // Where a person's stream comes from (Marcus, 29 Nov): someone on the left from the left edge, on the right from the
  // right, in the middle from above; a little different each time.
  const aimStream = (p, i) => { if (p.dust && p.dustSrc && p.appear !== undefined && p.appear > 0.001 && p.appear < 0.999) return; /* turned round mid-way: the grains go back the way they came, never jump */ const mid = (people.length - 1) / 2, side = i < mid - 0.01 ? -1 : i > mid + 0.01 ? 1 : 0; p.dustStream = true;
    p.dustSrc = side ? new THREE.Vector3(center.x + side * height * (1.0 + Math.random() * 0.4), center.y + (Math.random() - 0.3) * height * 0.5, center.z + height * 0.15) : new THREE.Vector3(center.x + (Math.random() - 0.5) * height * 0.3, center.y + height * 1.0, center.z + height * 0.15); };
  const dustFor = (mg, cg) => { let d = dusts.get(mg); if (d) return d;
    const pos = [], nor = [], from = [], delay = [], grp = [], lo = center.y - height / 2;
    /* a third more grains than before (Marcus, 29 Nov: a little more dust) */
    for (const [g, stride] of [[mg, 3], [cg, 9]]) { const a = g.getAttribute('position'), na = g.getAttribute('normal'), ga = g === mg ? g.getAttribute('aGroup') : null; for (let i = 0; i < (g.userData.n0 || a.count); i += stride) { /* hands and feet are dense: fewer points there, or they turn to blobs */ const x = a.getX(i), y = a.getY(i), z = a.getZ(i); pos.push(x, y, z); nor.push(na.getX(i), na.getY(i), na.getZ(i)); grp.push(ga ? ga.getX(i) : -1); grp.push(ga ? ga.getX(i) : -1);
      const t = Math.random() * 6.283, u = Math.random() * 2 - 1, r = height * (0.15 + Math.random() * 0.45), s = Math.sqrt(1 - u * u);
      from.push(Math.cos(t) * s * r, u * r * 0.7 - height * 0.08, Math.sin(t) * s * r); delay.push(Math.min(1, 0.65 * (y - lo) / height + 0.35 * Math.random())); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('aFrom', new THREE.Float32BufferAttribute(from, 3)); geo.setAttribute('aDelay', new THREE.Float32BufferAttribute(delay, 1)); geo.setAttribute('aG', new THREE.Float32BufferAttribute(grp, 1));
    d = new THREE.Points(geo, dustMat); d.frustumCulled = false; d.visible = false; d.renderOrder = 5; fig.add(d); dusts.set(mg, d); dustAll.push(d); return d; };
  /* The same dust, from you as you stand to you with the bar in your hands (Marcus, 1 Jan: "transition to it needs to be better, less lag"): every
     grain sits on a point of your body and goes to that same point in the lift, over the shortest way, a little loose in between. The bar's
     grains come out of your arms and chest. Made ahead (liftReady). */
  const morphMat = dustMat.clone(); morphMat.uniforms = { ...dustMat.uniforms, uT: { value: 0 }, uA: { value: 0 }, uTurn: { value: new THREE.Vector4() } /* how far a grain still is from where the figure stands now: on the body, in the lift; and what it turns around */, uSize: { value: 2 }, uRes: { value: new THREE.Vector2(1, 1) }, uEdge: { value: 30 }, uPal: { value: dustMat.uniforms.uPal.value }, uHas: { value: dustMat.uniforms.uHas.value }, uInk: { value: new THREE.Color() } }; /* uInk: the lines' own colour, light in the dark */
  morphMat.vertexShader = dustMat.vertexShader.replace('attribute vec3 aFrom;', 'attribute vec3 aFrom; attribute vec3 aTo; uniform float uA; uniform vec4 uTurn; vec3 turned(vec3 p, float by){ float c = cos(by), s = sin(by); return vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s); }').replace(/float spread[\s\S]*?uArc \* uStream;/, 'float k = clamp((uT - aDelay * 0.35) / 0.65, 0.0, 1.0); k = k * k * k * (k * (k * 6.0 - 15.0) + 10.0); vec3 p = mix(position, aTo, k) + aFrom * sin(3.14159 * k); float by = mix(uTurn.x, uTurn.y, k); vec3 mid = vec3(uTurn.z, 0.0, uTurn.w); p = turned(p - mid, by) + mid;').replace('normalMatrix * normal', 'normalMatrix * turned(normal, by)').replace(/vA = smoothstep[^;]*;/, 'vA = uA * (aG > 0.5 ? 1.0 : aG < -1.5 ? 0.9 : 0.4);').replace('mix(uInk, uPal[g], 0.7)', 'uPal[g]').replace('mix(uInk, uClay, step(0.86, fract(aDelay * 53.3)))', 'aG < -1.5 ? vec3(0.62 + 0.3 * fract(aDelay * 53.3)) : uInk').replace(/\}\s*$/, 'if (aG > -1.5) vCol = pow(vCol, vec3(0.4545)); }'); /* each grain in the colour it has on the body, the bar's in steel */
  morphMat.fragmentShader = dustMat.fragmentShader.replace('vA * 0.55 * edge * (1.0 - d * 2.0)', 'vA * edge * (1.0 - d * 2.0)');
  const morphs = new WeakMap(), morphFor = (p, up, top, steel, grip) => { const key = `${p.wx},${p.cm},${liftKg}`; let one = morphs.get(up.muscleGeo); if (one?.key === key) return one.cloud; if (one) { fig.remove(one.cloud); one.cloud.geometry.dispose(); dustAll.splice(dustAll.indexOf(one.cloud), 1); }
    const A = [], B = [], N = [], F = [], D = [], G = [], chest = [], loose = (r) => { const t = Math.random() * 6.283, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u) * r; F.push(Math.cos(t) * s, u * r, Math.sin(t) * s); };
    for (const [from, to, stride] of [[up.muscleGeo, top.muscleGeo, 3], [up.ctxGeo, top.ctxGeo, 9]]) { const a = from.getAttribute('position').array, b = to.getAttribute('position').array, n = from.getAttribute('normal').array, g = from === up.muscleGeo ? from.getAttribute('aGroup').array : null;
      for (let i = 0; i < (from.userData.n0 || a.length / 3); i += stride) { const o = i * 3, y = a[o + 1]; A.push(a[o], y, a[o + 2]); B.push(b[o], b[o + 1], b[o + 2]); N.push(n[o], n[o + 1], n[o + 2]); G.push(g ? g[i] : -1); D.push(Math.random()); loose(height * (0.01 + 0.05 * Math.random())); if (Math.abs(a[o]) > 0.12 && y > -0.2 && y < 0.6) chest.push([o, !g]); } }
    /* the steel's lie evenly over all of it: on its corners alone you saw a cage of lines */
    const bar = steel.geometry.getAttribute('position').array, a = up.muscleGeo.getAttribute('position').array, c = up.ctxGeo.getAttribute('position').array, side = [[], []], tris = bar.length / 9, sum = new Float32Array(tris), P = [0, 0, 0]; for (const [o, skin] of chest) { const list = skin ? c : a; side[list[o] < 0 ? 0 : 1].push(list[o], list[o + 1], list[o + 2]); }
    for (let t = 0, all = 0; t < tris; t++) { const o = t * 9, x = bar[o + 3] - bar[o], y = bar[o + 4] - bar[o + 1], z = bar[o + 5] - bar[o + 2], u = bar[o + 6] - bar[o], v = bar[o + 7] - bar[o + 1], w = bar[o + 8] - bar[o + 2]; all += Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u); sum[t] = all; }
    for (let i = 0, t = 0; side[0].length && side[1].length && i < 9000; i++) { const want = (i + Math.random()) / 9000 * sum[tris - 1]; while (t < tris - 1 && sum[t] < want) t++; let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; } for (let q = 0; q < 3; q++) P[q] = bar[t * 9 + q] * (1 - u - v) + bar[t * 9 + 3 + q] * u + bar[t * 9 + 6 + q] * v;
      const from = side[P[0] < 0 ? 0 : 1], f = Math.floor(Math.random() * from.length / 3) * 3; A.push(from[f], from[f + 1], from[f + 2]); B.push(P[0] * grip.x, grip.y + P[1] * grip.k, grip.z + P[2] * grip.x); N.push(0, 1, 0); G.push(-2); D.push(0.3 + 0.7 * Math.random()); loose(height * 0.05 * Math.random()); }
    const geo = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', A, 3], ['aTo', B, 3], ['normal', N, 3], ['aFrom', F, 3], ['aDelay', D, 1], ['aG', G, 1]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    const cloud = new THREE.Points(geo, morphMat); cloud.frustumCulled = false; cloud.visible = false; cloud.renderOrder = 5; fig.add(cloud); dustAll.push(cloud); morphs.set(up.muscleGeo, { key, cloud }); return cloud; };
  const breastMat = new THREE.MeshLambertMaterial({ color: '#EEE3D8', transparent: true, opacity: 0.85, depthWrite: false });
  // A soft, lit form that fades out at its edge and melts into the chest along its upper slope (no sticker line).
  breastMat.onBeforeCompile = (s) => { s.vertexShader = 'varying float vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUp = position.y;');
    s.fragmentShader = 'varying float vUp;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float rim = 1.0 - abs(dot(normal, normalize(vViewPosition))); diffuseColor.a *= (1.0 - 0.75 * rim * rim) * (1.0 - smoothstep(-0.1, 0.9, vUp));\n#include <opaque_fragment>'); };
  const bGeo = breastGeo(THREE), breasts = [1, -1].map((x) => { const b = new THREE.Mesh(bGeo, breastMat); b.scale.set(0.072, 0.066, 0.066); b.position.set(x * 0.076, 0.372, 0.1); b.rotation.set(0.35, x * 0.45, 0); b.renderOrder = 1; fig.add(b); return b; });
  // The Book drawing: its own scene, drawn first while a muscle is picked; the solid scene (now only the picked
  // muscle) goes on top. Depth of the nearest surface, the faint layers behind, contours, then the near surface.
  const LU = { uFlesh: U.uFlesh, uPal: U.uPal, uHas: { value: new Array(16).fill(0) }, uSel: U.uSel, uPick: U.uPick, uPickOn: U.uPickOn, uClay: U.uClay, uPlain: U.uPlain, uFreq: { value: 300 }, uFade: { value: 0 }, uInk: { value: new THREE.Color('#3A3633') } };
  const lineMat = (fibre, ghost) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !ghost, side: fibre ? THREE.FrontSide : THREE.DoubleSide,
    uniforms: { ...LU, uFibre: { value: fibre }, uGhost: { value: ghost }, uDepth: { value: new THREE.Vector2(6, 0.2) } }, vertexShader: L_V, fragmentShader: L_F });
  const HPX = { value: new THREE.Vector2() };
  const hullMat = new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0.5, polygonOffsetUnits: 1, uniforms: { uPx: HPX, uFade: LU.uFade, uInk: { value: new THREE.Color('#4F4A45') } },
    vertexShader: 'uniform vec2 uPx; varying float vZ; void main(){ vec4 c = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec3 nv = normalize(normalMatrix * normal); vZ = nv.z; c.xy += nv.xy * uPx * c.w; gl_Position = c; }',
    fragmentShader: 'uniform vec3 uInk; uniform float uFade; varying float vZ; void main(){ gl_FragColor = vec4(uInk, uFade * mix(1.0, 0.14, smoothstep(0.35, 0.85, -vZ)));\n#include <colorspace_fragment>\n}' });
  // Depth of every muscle but the picked one, so the picked one can be found behind them (x-ray) and in front.
  const depthM = new THREE.ShaderMaterial({ colorWrite: false, uniforms: { uSel: U.uSel, uPick: U.uPick, uPickOn: U.uPickOn },
    vertexShader: 'uniform vec4 uSel; uniform float uPick[16]; uniform float uPickOn; attribute float aGroup; varying float vS; void main(){ vS = max(max((1.0 - step(0.5, abs(aGroup - uSel.x))) * uSel.y, (1.0 - step(0.5, abs(aGroup - uSel.z))) * uSel.w), uPick[int(aGroup + 0.5)] * uPickOn * (1.0 - max(uSel.y, uSel.w))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying float vS; void main(){ if (vS > 0.5) discard; gl_FragColor = vec4(0.0); }' }), depthC = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const dScene = new THREE.Scene(), dPivot = new THREE.Group(), dFig = new THREE.Group(); dFig.position.copy(center).negate(); dPivot.add(dFig); dScene.add(dPivot);
  // In the dark the head's ink outline goes and glass takes its place (brain3d.js). uBare 1 = no ink on the head.
  const BARE = { value: 0 }; /* and the neck's lines fade out before the jaw */
  const bare = (mat) => { mat.uniforms.uBare = BARE; mat.vertexShader = `${/aRest;/.test(mat.vertexShader) ? '' : 'attribute vec3 aRest; '}attribute float aHead; varying float vHd;\n${mat.vertexShader.replace(/void main\(\)\s*\{/, 'void main(){ vHd = max(aHead, smoothstep(0.60, 0.69, aRest.y));')}`;
    const end = mat.fragmentShader.lastIndexOf('}'); mat.fragmentShader = `uniform float uBare; varying float vHd;\n${mat.fragmentShader.slice(0, end)} gl_FragColor.a *= 1.0 - vHd * uBare;\n}`; return mat; };
  { const was = ctxMat.onBeforeCompile; ctxMat.onBeforeCompile = (sh, gl) => { was.call(ctxMat, sh, gl); sh.uniforms.uBare = BARE; sh.vertexShader = `${/attribute float aHead/.test(sh.vertexShader) ? '' : 'attribute float aHead;\n'}varying float vBareH;\n` + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBareH = aHead;'); sh.fragmentShader = 'uniform float uBare; varying float vBareH;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if (vBareH * uBare > 0.5) discard;'); }; } /* on a dark card the head is light, not skin */
  const hullBare = hullMat.clone(), FIST = { value: 0 }; hullBare.uniforms = { ...hullMat.uniforms, uFist: FIST }; bare(hullBare);
  /* a hand closed on a bar (lift3d.js): only the line round the whole fist, none between the fingers folded over each other */
  hullBare.vertexShader = 'uniform float uFist; ' + hullBare.vertexShader.replace(/\}$/, ' if (uFist > 0.5 && aRest.y < 0.012 && aRest.y > -0.3 && abs(aRest.x) > 0.2) { vec4 far = projectionMatrix * (modelViewMatrix * vec4(position, 1.0) - vec4(0.0, 0.0, 0.075, 0.0)); gl_Position.z = far.z / far.w * gl_Position.w; } }');
  depthC.onBeforeCompile = (sh) => { sh.uniforms.uBare = BARE; sh.vertexShader = 'attribute float aHead; varying float vHd;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHd = aHead;'); sh.fragmentShader = 'uniform float uBare; varying float vHd;\n' + sh.fragmentShader.replace('void main() {', 'void main() { if (vHd * uBare > 0.5) discard;'); };
  const dMesh = (isCtx, mat, order) => { const x = new THREE.Mesh(isCtx ? ctxGeo : muscleGeo, mat); x.renderOrder = order; x.userData.ctx = isCtx; dFig.add(x); return x; };
  const ghosts = [dMesh(false, bare(lineMat(1, 1)), 1), dMesh(true, bare(lineMat(0, 1)), 1)];
  const xrayMat = mkMuscle(true);
  dScene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c4, 2.2)); { const sun2 = new THREE.DirectionalLight(0xffffff, 1.1); sun2.position.set(2, 3, 4); dScene.add(sun2); }
  const xrayMesh = dMesh(false, xrayMat, 4);
  const dMeshes = [dMesh(false, depthM, -1), dMesh(true, depthC, -1), ...ghosts, xrayMesh, dMesh(false, hullBare, 2), dMesh(true, hullBare, 2), dMesh(false, bare(lineMat(1, 0)), 3), dMesh(true, bare(lineMat(0, 0)), 3)];
  /* What is inside the hands and feet: their nerves, a pair along every finger and toe (Marcus, 25 Dec: no bones, they are
     nowhere else; "those nerves that go out to the fingers be that same colour"). The fingers' take the forearms' colour, the
     toes' the calves'. The paths follow the model's own finger and toe bones (RAYS, right side). Seen through the skin only,
     so the forearm and the calf cover where they come from. */
  const handMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, uniforms: { uA: { value: 0 }, uLit: { value: 0 }, uThin: { value: 0 }, uHand: { value: new THREE.Color() }, uFoot: { value: new THREE.Color() }, uOwn: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'attribute float aR; attribute float aF; uniform float uThin; uniform vec3 uHand; uniform vec3 uFoot; uniform vec2 uOwn; varying vec3 vN; varying vec4 vC; void main(){ vN = normalize(normalMatrix * normal); vC = vec4(mix(uHand, uFoot, aF), mix(uOwn.x, uOwn.y, aF)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * max(aR, uThin), 1.0); }',
    fragmentShader: `uniform float uA; uniform float uLit; varying vec3 vN; varying vec4 vC; void main(){ vec3 n = normalize(vN); float lit = clamp(dot(n, normalize(vec3(-0.42, 0.55, 0.72))) * 0.5 + 0.5, 0.0, 1.0); gl_FragColor = vec4(mix(vC.rgb * mix(0.5, 1.12, lit), vec3(1.0, 0.97, 0.94), 0.45 * uLit), uA * vC.a);
      #include <colorspace_fragment>
    }` });
  const nerveMesh = new THREE.Mesh(new THREE.BufferGeometry(), handMat); nerveMesh.renderOrder = 5; nerveMesh.visible = false; nerveMesh.frustumCulled = false; dFig.add(nerveMesh);
  const nerveGeos = new Map(), nervesOf = (shape, fem) => { const key = `${shape ? `${shape.a},${shape.t}` : ''}|${fem ? 1 : 0}`; let geo = nerveGeos.get(key); if (geo) return geo;
    const slim = shape ? slimAt(shape.a, shape.t) : null, bend = slim ? (fem ? (...v) => FEMALE(...slim(...v)) : slim) : fem ? FEMALE : (...v) => v;
    const pos = [], nor = [], rad = [], foot = [], idx = [], P = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), RING = 5;
    const strand = (points, r0, r1, isFoot, steps) => { for (const side of [1, -1]) { const path = new THREE.CatmullRomCurve3(points.map((v) => new THREE.Vector3(...bend(v[0] * side, v[1], v[2]))), false, 'centripetal'), first = rad.length;
      for (let i = 0; i <= steps; i++) { const f = i / steps; path.getPoint(f, P); path.getTangent(f, T); X.set(0, 0, 1).cross(T).normalize(); Y.crossVectors(T, X);
        for (let k = 0; k < RING; k++) { const a = k / RING * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(P.x, P.y, P.z); nor.push(X.x * c + Y.x * s, X.y * c + Y.y * s, X.z * c + Y.z * s); rad.push(r0 + (r1 - r0) * f); foot.push(isFoot); } }
      for (let i = 0; i < steps; i++) for (let k = 0; k < RING; k++) { const a = first + i * RING + k, b = first + i * RING + (k + 1) % RING; idx.push(a, b, a + RING, b, b + RING, a + RING); } } };
    for (const { roots, rays, wide, isFoot } of RAYS) for (const ray of rays) for (const edge of [1, -1]) {
      const beside = ray.map((v, i) => { const was = ray[Math.max(0, i - 1)], next = ray[Math.min(ray.length - 1, i + 1)]; T.set(next[0] - was[0], next[1] - was[1], next[2] - was[2]).normalize(); X.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); const w = edge * wide * (i === ray.length - 1 ? 0.35 : i === 0 ? 0.6 : 1); return [v[0] + X.x * w, v[1] + X.y * w, v[2] + X.z * w]; });
      const root = roots[ray.at ?? 0].map((v) => [v[0] + edge * 0.0012, v[1], v[2]]);
      strand([...root, ...beside], 0.0017, 0.0009, isFoot, 26);
      /* fine side branches, as nerves have them */
      for (let i = 1; i < beside.length; i++) { const a = beside[i - 1], b = beside[i], from = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * 0.35), to = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * 0.85), out = edge * wide * (i === 1 ? 0.9 : 0.55); strand([from, [(from[0] + to[0]) / 2 + out * 0.7, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], [to[0] + out, to[1], to[2]]], 0.0009, 0.0004, isFoot, 6); } }
    geo = new THREE.BufferGeometry(); for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['aR', rad, 1], ['aF', foot, 1]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); geo.setIndex(idx); nerveGeos.set(key, geo); return geo; };
  /* The same picture for far less work (22 Dec: the opened figure lagged on the phone). A muscle that stands solid also got
     its see-through lines, at zero strength, so nobody could see them: only the lines of the others are drawn now
     (partsOf). Exact to the pixel. While something fades it is drawn as before. */
  const [depthMesh, inkM, inkGhostM] = [dMeshes[0], dMeshes[7], ghosts[0]];
  const solidSet = () => { const v = sel.y === 1 && sel.w === 0 ? U.uPick.value.map((_, g) => (g === Math.round(sel.x) ? 1 : 0)) : sel.y === 0 && sel.w === 0 && U.uPickOn.value === 1 ? U.uPick.value : null; return v && v.every((k) => k === 0 || k === 1) ? v : null; };
  /* Two lists of triangles per body and set, in one row: first the ones that are lines (rest), then the ones that stand solid
     (only). The corners themselves are shared. The last few sets are kept, so a row of people who share a body and train
     different muscles doesn't fill them again for every picture. mixed: a triangle belongs to both, so the solid ones
     can't be drawn alone. */
  const parts = new WeakMap(), partsOf = (geo, set) => { const key = set.join(''); let own = parts.get(geo); if (!own) parts.set(geo, own = []);
    let one = own.find((x) => x.key === key); if (one) { one.at = ++partsAt; return one; }
    if (own.length < 6) { const index = new THREE.BufferAttribute(new geo.index.array.constructor(geo.index.array.length), 1).setUsage(THREE.DynamicDrawUsage), made = () => { const g = new THREE.BufferGeometry(); for (const name in geo.attributes) g.setAttribute(name, geo.attributes[name]); g.setIndex(index); g.boundingSphere = geo.boundingSphere; return g; }; own.push(one = { rest: made(), only: made(), index }); }
    else one = own.reduce((a, x) => (x.at < a.at ? x : a));
    one.key = key; one.at = ++partsAt; one.mixed = false;
    const from = geo.index.array, whose = geo.userData.coarse || from, by = from.length / whose.length, to = one.index.array, group = geo.getAttribute('aGroup').array; let n = 0, end = from.length;
    /* whose: one look for the four triangles that rounder made of one */
    const put = (i) => { for (let k = i * by, last = k + 3 * by; k < last; k++) to[n++] = from[k]; }, hold = new Uint8Array(whose.length / 3);
    for (let i = 0; i < whose.length; i += 3) { const k = (set[Math.round(group[whose[i]])] ? 1 : 0) + (set[Math.round(group[whose[i + 1]])] ? 1 : 0) + (set[Math.round(group[whose[i + 2]])] ? 1 : 0); hold[i / 3] = k;
      if (k < 3) { if (k) one.mixed = true; put(i); } }
    { const only = n; for (let i = 0; i < whose.length; i += 3) if (hold[i / 3] === 3) put(i); n = only; }
    one.rest.setDrawRange(0, n); one.only.setDrawRange(n, end - n); one.index.needsUpdate = true; return one; };
  let partsAt = 0;
  /* Nothing on its way (no build, no dust, no fade): the solid muscles are drawn alone, with the same look written without
     "discard" and without mixing. An iPhone can then skip every point that another muscle covers before it works out its
     fibres and light; with them it works out all of them, front and back, for every picture (26 Dec, the turn lagged).
     Exact to the pixel. tools/still-check.cjs holds it. */
  const stillMats = [THREE.FrontSide, THREE.DoubleSide].map((side) => { const m = mkMuscle(false, true); m.side = side; return m; }), stillXray = mkMuscle(true, true);
  /* A row of more than three makes muscleMat's program for front sides only, and it can keep that one when a single body
     follows: the light on some edges is then a hair different. The quick way follows it, so nothing looks other than before. */
  const stillOdd = mkMuscle(false, true, true), lightsBoth = new WeakMap(), stillFor = (side) => { if (side !== THREE.DoubleSide) return stillMats[0]; const { program, fragmentShader } = renderer.properties.get(muscleMat).currentProgram || {}; if (!program) return stillMats[1];
    if (!lightsBoth.has(program)) lightsBoth.set(program, gl.getShaderSource(fragmentShader)?.includes('#define DOUBLE_SIDED') !== false); return lightsBoth.get(program) ? stillMats[1] : stillOdd; };
  stillOdd.side = THREE.DoubleSide;
  let stillOn = false; /* made ready in a quiet moment; until then it is drawn the long way */
  const stillSoon = () => setTimeout(() => (window.requestIdleCallback || setTimeout)(async () => { if (dead || stillOn) return; const own = new THREE.Scene(); own.add(new THREE.HemisphereLight(), new THREE.DirectionalLight(), ...[...stillMats, stillOdd, stillXray].map((m) => { const x = new THREE.Mesh(muscleGeo, m); x.frustumCulled = false; return x; }));
    try { await renderer.compileAsync(own, cam); if (dead) return; await drawOnce([[own, cam]]); stillOn = !dead; } catch {} }, { timeout: 1500 }), 700);
  /* The lift (Marcus, 30 Dec: "in dev, I'm going to be able to click a dev mode and it's going to show deadlift mode instead. And I'll see myself
     spinning, holding a deadlift"): your own figure, turned at its joints by lift3d.js, with the bar in its hands. Everything it is drawn with
     stays as it is. Only you, only where your whole body stands: not the head on Home's card, not in Mind, not in a video. */
  let liftOn = '', lift = null, liftWait = false, liftKg = 290, liftKeep = false /* for a moment, in the Wrapped */, morph = null /* on its way into the lift or out of it, see liftDust */, liftEdge = 0 /* there are words from here on, on the canvas: the bar ends before them */; const LIFT_AT = new THREE.Vector3(0, -0.10, -0.04), AT = { on: [0, -0.10, -0.04], top: [0, 0.005, 0.02] } /* what it turns around: the middle of the mass, at the glutes */, TOP_AT = new THREE.Vector3(...AT.top), FRONT = 0.3 /* and it starts more from the front (Marcus, 30 Dec) */, LEAN = 5.5 * Math.PI / 180 /* and you look down on it a little */;
  const lifting = (p) => liftOn && people.length === 1 && p?.id === 'me' && (!brain.thin || liftKeep) && !(brain.on > 0) && !brain.onTo && !shotStand && !duo, leanX = (p) => tiltX + (lifting(p) && liftOn === 'on' ? LEAN : 0) /* locked out you look straight at it, so both sides hang level (Marcus, 31 Dec: "it looks like uneven deadlift") */;
  const liftLoad = () => { if (lift || liftWait) return; liftWait = true; Promise.all([import('/lift3d.js'), fetch('/things/marks.json').then((r) => r.json())]).then(([kit, marks]) => { let worker = null; const jobs = new Map(); let n = 0; try { worker = new Worker(new URL('./lift3d.js', import.meta.url), { type: 'module' }); worker.onmessage = ({ data }) => { jobs.get(data.key)?.(data.error ? null : data); jobs.delete(data.key); }; worker.onerror = () => { worker = null; for (const done of jobs.values()) done(null); jobs.clear(); }; } catch { worker = null; }
    /* Bare steel is what it mirrors (Marcus, 31 Dec: "It just doesn't look like metal, especially on the outside. It looks super drawn on"): so it stands in a real
       photographed studio with the lights of the Wrapped's plates in it (things/room.webp, made by tools/things/room.py: the room five times, softer each time, for smooth
       and duller steel). The room stands still, so its lights run over the steel as you spin; a turned surface has the lathe's fine grooves, which spread them across. */
    const room = new THREE.TextureLoader().load('/things/room.webp', () => { dirty = true; kick(); }); room.generateMipmaps = false; room.minFilter = THREE.LinearFilter; room.wrapS = THREE.RepeatWrapping;
    const bar = new THREE.ShaderMaterial({ uniforms: { tRoom: { value: room }, uAlpha: U.uAlpha }, vertexShader: 'attribute float aTone; attribute vec3 aRound; attribute vec2 aCut; varying float vT; varying vec2 vK; varying vec3 vN; varying vec3 vV; varying vec3 vR; void main(){ vT = aTone; vK = aCut; vN = normalMatrix * normal; vR = normalMatrix * aRound; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }',
      fragmentShader: `uniform sampler2D tRoom; uniform float uAlpha; varying float vT; varying vec2 vK; varying vec3 vN; varying vec3 vV; varying vec3 vR;
        vec3 strip(vec2 a, float k){ vec3 q = texture2D(tRoom, vec2(a.x, 1.0 - (k + clamp(1.0 - a.y, 0.004, 0.996)) / 5.0)).rgb; return q * q * 8.0; }
        vec3 studio(vec3 r, float ro){ r = normalize(r); vec2 a = vec2(atan(r.x, r.z) / 6.28318 + 0.5, asin(clamp(r.y, -1.0, 1.0)) / 3.14159 + 0.5); float k = clamp(ro, 0.0, 1.0) * 4.0, f = min(3.0, floor(k)); return mix(strip(a, f), strip(a, f + 1.0), k - f); }
        float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
        float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
        float n2(vec2 x){ vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i.x + i.y * 57.0), h1(i.x + 1.0 + i.y * 57.0), f.x), mix(h1(i.x + i.y * 57.0 + 57.0), h1(i.x + 58.0 + i.y * 57.0), f.x), f.y); }
        void main(){ if (uAlpha < 0.999 && fract(sin(dot(floor(gl_FragCoord.xy / 1.5), vec2(12.9898, 78.233))) * 43758.5453) > uAlpha) discard; /* it forms with the body, grain by grain */
          vec3 n = normalize(vN), v = normalize(vV), t = vec3(0.0); float tone = vT, ro = 0.16, spread = 0.0, ao = 1.0, own = 0.0, low = 0.0;
          /* how straight ahead you see it (1) or along its length (0), and how large a pixel is there: seen whole from the front the bar is 14 pixels thick, and what is fine
             on it was gone (Marcus, 1 Jan: "straight ahead, you don't see any of the quality"). Turned aside everything stays as he likes it. */
          float ahead = dot(vR, vR) > 0.01 ? 1.0 - smoothstep(0.30, 0.75, abs(dot(normalize(cross(n, normalize(vR))), v))) : 0.0, dot1 = max(length(dFdx(vV.xy)), 1e-6);
          if (dot(vR, vR) > 0.01) { t = normalize(vR); spread = vT > 0.35 ? 0.26 : 0.2; }
          if (vT > 0.95 && vT < 1.05) own = 0.16; /* the tops of rim, spokes and hub */
          if (vT > 1.24 && vT < 1.5) { spread = 0.12; ro = 0.08; } /* a bevel: polished */
          if (vT > 1.5 && vT < 2.5) { /* The shaft: bare steel, silver all along (Marcus, 31 Dec: "Bar needs to be silver"; 1 Jan: "is this bar black?": as smooth as a mirror it only showed the dark room). Ground round and round, so the light lies long on it; cut in
               diamonds where you hold it, which is dull and grey, smooth in the middle, in the one ring and the last 20 cm before the sleeves, as on a Texas deadlift bar. */
            float x = abs(vK.y), px = max(fwidth(vK.y), 1e-6), e = max(0.0012, px), cut = smoothstep(0.105 - e, 0.105 + e, x) * (1.0 - smoothstep(0.5145 - e, 0.5145 + e, x)) * smoothstep(0.0022, 0.0022 + e, abs(x - 0.405)); vec3 along = normalize(cross(n, t));
            vec2 k = vec2(vK.x * 1.25 + vK.y * 0.72, vK.x * 1.25 - vK.y * 0.72) / 0.00177 /* 24 and 24 grooves round it, 30 degrees to its length */; float w = max(fwidth(k.x), fwidth(k.y)), fine = cut * (1.0 - smoothstep(0.22, 0.6, w)); vec2 g = fract(k) - 0.5, up = sign(g) * smoothstep(0.06, 0.2, abs(g)) * (1.0 - smoothstep(0.40, 0.5, abs(g)) * 0.4);
            n = normalize(n - (t * (up.x + up.y) * 0.34 + along * (up.x - up.y) * 0.22) * fine); float deep = smoothstep(0.34, 0.5, max(abs(g.x), abs(g.y)));
            /* from farther off than its real diamonds can be seen, the same diamonds in larger ones, never under four pixels, one size passing into the next */
            float size = max(0.0, log2(4.2 * dot1 / 0.00177)), step1 = floor(size), far = cut * ahead * smoothstep(0.0, 1.0, size); vec2 k1 = abs(fract(k / exp2(step1)) - 0.5), k2 = abs(fract(k / exp2(step1 + 1.0)) - 0.5); float groove = mix(smoothstep(0.20, 0.46, max(k1.x, k1.y)), smoothstep(0.20, 0.46, max(k2.x, k2.y)), size - step1);
            float line = (n1(vK.y * 5200.0) - 0.5) * (1.0 - smoothstep(0.00006, 0.0002, px)) + (n1(vK.y * 900.0 + 7.0) - 0.5) * (1.0 - smoothstep(0.0004, 0.0012, px)), glint = n2(vec2(vK.x * 700.0, vK.y * 520.0)) - 0.5; n = normalize(n + along * line * 0.05 * (1.0 - cut));
            tone = mix(0.95, 0.86, cut) * (1.0 - fine * 0.62 * deep) * (1.0 + cut * glint * 0.07 * (1.0 - smoothstep(0.0012, 0.003, px))); ro = mix(0.24, 0.40, cut); spread = mix(0.30, 0.36, cut); own = mix(0.11, 0.07, cut); ao = 0.35 + 0.65 * smoothstep(0.7175, 0.700, x); tone *= 1.0 + far * (0.24 - 1.0 * groove); own *= 1.0 - far * 0.7 * groove; low = 0.5 * ahead * (1.0 - far * groove); }
          if (vT > 5.5 && vT < 6.5) { /* chrome: the collars and sleeves */ tone = 1.06; ro = 0.10; spread = 0.10; own = 0.07; }
          if (vT > 6.5) { /* the cap in the end of a sleeve: dull steel, turned, a small mark in its middle */ float r = length(vK), px = max(fwidth(r), 1e-6), g = (n1(r * 5200.0) - 0.5) * (1.0 - smoothstep(0.00006, 0.0002, px)) + (n1(r * 1500.0) - 0.5) * (1.0 - smoothstep(0.0003, 0.0009, px)); n = normalize(n + normalize(cross(n, t)) * g * 0.10); tone = (0.80 + 0.10 * g) * mix(0.35, 1.0, smoothstep(0.0012, 0.0012 + px, r)); ro = 0.30; spread = 0.34; own = 0.13; ao = 0.5 + 0.5 * smoothstep(0.0182, 0.0155, r); }
          if (vT > 4.5 && vT < 5.5) { /* the outside of a plate: the lathe's grooves run round it, some deeper, and every plate took them a little differently */
            float who = floor(vK.x / 2.0 + 0.01), e = abs(vK.y), w = max(fwidth(vK.y), 1e-4), fine = 1.0 - smoothstep(0.02, 0.09, w), wide = 1.0 - smoothstep(0.10, 0.45, w); vec3 along = normalize(cross(n, t));
            float g = (n1(vK.y * 46.0 + who * 31.0) - 0.5) * fine + (n1(vK.y * 9.0 + who * 17.0) - 0.5) * 0.9 * wide, wear = n2(vec2(vK.x * 26.0, vK.y * 2.0 + who * 9.0)); n = normalize(n + along * g * 0.07 + t * (n2(vec2(vK.x * 14.0, vK.y * 1.2 + who * 5.0)) - 0.5) * 0.035);
            tone = 0.84 + 0.06 * (h1(who + 3.0) - 0.5) + 0.05 * (n1(vK.y * 30.0 + who * 13.0) - 0.5) * fine; ro = 0.20 + 0.13 * wear; spread = 0.20 + 0.06 * h1(who); own = 0.07 * smoothstep(1.0, 0.80, e); ao = 0.12 + 0.88 * smoothstep(1.0, 0.80, e);
            /* straight ahead: the edges broken and bright, the gap to the next plate dark, the lathe's lines as wide as a pixel can show, and a second light from below, so it is round steel */
            float turned = n1(vK.y * min(46.0, 0.0245 / (2.2 * dot1)) + who * 23.0) - 0.5, edge = smoothstep(0.70, 0.80, e) * (1.0 - smoothstep(0.82, 0.90, e)); tone = mix(tone, tone * (0.94 + 0.36 * turned) + 0.26 * edge, ahead); ro = mix(ro, ro * 0.8, ahead); own = mix(own, (0.05 + 0.16 * edge) * smoothstep(0.98, 0.88, e), ahead); tone *= 1.0 - 0.96 * ahead * smoothstep(0.84, 0.95, e); low = 0.62 * ahead * (1.0 + 0.9 * turned + edge) * smoothstep(0.95, 0.86, e); }
          if (vT > 2.5 && vT < 3.5) { /* the floor of the dish: the Wrapped's own steel (Marcus, 31 Dec: "have the texture from the wrapped"), light and dull, with clouds in it, and in the shade where a wall stands */
            float r = length(vK) * 0.225, cloud = n2(vK * 9.0) * 0.6 + n2(vK * 21.0 + 7.0) * 0.4, arm = abs(abs(vK.x) - abs(vK.y)) * 0.159; float px = max(fwidth(r), 1e-6), turned = (n1(r * 2600.0) - 0.5) * (1.0 - smoothstep(0.00012, 0.0004, px)) + (n1(r * 800.0 + 3.0) - 0.5) * (1.0 - smoothstep(0.0004, 0.0014, px)); n = normalize(n + normalize(cross(n, t)) * turned * 0.11); /* the lathe's fine rings (1 Jan: "just a touch more real") */ tone = 0.62 + 0.16 * (cloud - 0.5) + 0.07 * turned; ro = 0.30 + 0.16 * cloud; spread = 0.46; own = 0.14 + 0.10 * (cloud - 0.5);
            ao = (0.45 + 0.55 * smoothstep(0.0, 0.020, arm - 0.0045)) * (0.55 + 0.45 * smoothstep(0.210, 0.188, r)) * (0.5 + 0.5 * smoothstep(0.050, 0.070, r)); }
          if (vT > 3.5 && vT < 4.5) { /* the ground top of a letter */ tone = 1.15; ro = 0.34; own = 0.62; }
          vec3 c = vec3(0.0); if (spread > 0.0) { vec3 b = normalize(cross(n, t)); for (int i = -4; i <= 4; i++) { float at = float(i) / 4.0; c += studio(reflect(-v, normalize(n + b * at * spread)), ro + 0.04) * (1.0 - 0.7 * at * at); } c /= 6.9; } else c = studio(reflect(-v, n), ro);
          float fr = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0), s = clamp(tone, 0.0, 1.15); vec3 steel = vec3(0.80, 0.81, 0.83) * (0.06 + 0.94 * s); c = c * mix(steel, vec3(1.0), fr * 0.6 * min(1.0, s * 2.0)) * mix(0.35, 1.0, ao);
          if (vT > 2.5 && vT < 3.5) own *= ao;
          c += own * (0.75 + 0.25 * n.y); if (low > 0.0) c += low * ao * (0.55 * pow(max(0.0, dot(n, normalize(vec3(0.0, -0.62, 0.78)))), 26.0) + 0.25 * pow(max(0.0, dot(n, normalize(vec3(0.0, -0.97, 0.24)))), 60.0)) * vec3(0.92, 0.96, 1.0); c = c * 1.05; c = c * (1.0 + c / 9.0) / (1.0 + c * 0.62); gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }` });
    const through = bar.clone(); through.uniforms = { ...bar.uniforms, uThin: { value: 0.5 } }; Object.assign(through, { transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, fragmentShader: `uniform float uThin; ${bar.fragmentShader.replace('vec4(c, 1.0)', 'vec4(c, uThin)')}` }); /* the bar in the hands is seen through them, as the leg behind a hand is */
    const under = new THREE.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }), hold = [fig, dFig].map((to) => { const g = new THREE.Group(); to.add(g); return g; }), bars = new Map(), made = { on: new WeakMap(), top: new WeakMap() }, HM = { on: kit.headMatrix(THREE, 'on'), top: kit.headMatrix(THREE, 'top') }, HI = { on: HM.on.clone().invert(), top: HM.top.clone().invert() };
    /* the figure as it stands in the lift, worked out once for each body, off the screen's thread */
    const pose = (geo, how) => { let own = made[how].get(geo); if (own) return own.geo; made[how].set(geo, own = { geo: null }); const a = (name) => geo.getAttribute(name).array, job = { how, key: ++n, pos: a('position'), nor: a('normal'), lift: a('aLift'), pid: geo.userData.pid, names: geo.userData.names };
      (worker ? new Promise((done) => { jobs.set(job.key, done); worker.postMessage(job); }) : Promise.resolve(null)).then((got) => { if (dead) return; const { P, N, L } = got || kit.posed(job), out = new THREE.BufferGeometry(); for (const name in geo.attributes) out.setAttribute(name, geo.attributes[name]);
        out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('aLift', new THREE.BufferAttribute(L, 1)); out.setIndex(geo.index);
        /* bent over you look down into the hollow of the neck: what you see there is the inner side of the back, in the shade */
        if (job.how === 'on' && geo.getAttribute('aO')) { const shade = geo.getAttribute('aO').array.slice(), deep = job.names.map((name) => /rhomboids|traps|lats|rotator_cuff|teres|erector|serratus|splenius|levator/.test(name)); for (let i = 0; i < job.pid.length; i++) { const x = Math.abs(job.pos[i * 3]), y = job.pos[i * 3 + 1], z = job.pos[i * 3 + 2]; if (!deep[job.pid[i]] || y < 0.36 || y > 0.72 || x > 0.19) continue; const inner = Math.min(1, Math.max(0, (job.nor[i * 3 + 2] - 0.05) / 0.3)) * Math.min(1, (0.19 - x) / 0.04), k = 1 - inner; shade[i] *= k; } out.setAttribute('aO', new THREE.BufferAttribute(shade, 1)); } out.computeBoundingBox(); out.computeBoundingSphere();
        const sum = new Float64Array(16), many = new Float64Array(16), group = a('aGroup'); for (let i = 0; i < group.length; i += 5) { const g = Math.round(group[i]); sum[g] += P[i * 3 + 1]; many[g]++; } Object.assign(out.userData, geo.userData, { from: geo, mid: Array.from(sum, (v, g) => v / Math.max(1, many[g])) }); own.geo = out; dirty = true; kick(); }); return null; };
    const barsMade = new Map(), barMade = (key, job) => { if (!barsMade.has(key)) { barsMade.set(key, null); const own = ++n; (worker ? new Promise((done) => { jobs.set(own, done); worker.postMessage({ key: own, bar: job }); }) : Promise.resolve(null)).then((got) => { if (dead) return; barsMade.set(key, got?.made || kit.barParts(THREE, job.grip, job.marks, job.kg)); dirty = true; kick(); }); } return barsMade.get(key); };
    /* the nerves of the hands and feet go with them */
    const nerves = { on: new WeakMap(), top: new WeakMap() }, nervesFor = (geo, how = liftOn) => { let own = nerves[how].get(geo); if (own) return own; const n = geo.getAttribute('aR').count, { P, N } = kit.posed({ how, pos: geo.getAttribute('position').array, nor: geo.getAttribute('normal').array, lift: new Float32Array(n), pid: new Uint8Array(n), names: ['context_bone'] }); own = new THREE.BufferGeometry(); for (const name in geo.attributes) own.setAttribute(name, geo.attributes[name]); own.setAttribute('position', new THREE.BufferAttribute(P, 3)); own.setAttribute('normal', new THREE.BufferAttribute(N, 3)); own.setIndex(geo.index); nerves[how].set(geo, own); return own; };
    const at = new THREE.Vector3(), inHead = (how) => (x, y, z) => { if (y > 0.745) return [x, y, z]; at.set(...kit.nerveAt(x, y, z, how)).applyMatrix4(HI[how]); return [at.x, at.y, at.z]; };
    let bending = null; const asked = {}; const cordBent = (how = liftOn) => { if (!brain.made) return false; if (bending !== brain.made) { bending = brain.made; asked.on = asked.top = false; } if (!asked[how]) { asked[how] = true; brain.made.bend(how, inHead(how)).then(() => { dirty = true; kick(); }); } return how === liftOn && brain.made.bent(how); };
    /* the brain and its nerves are drawn last, over everything: where the bar is in front of the body it is put back over them */
    const last = new THREE.Scene(), lPivot = new THREE.Group(), lFig = new THREE.Group(), lHold = new THREE.Group(), blind = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), [lMus, lCtx] = [muscle, ctx].map((m) => { const x = new THREE.Mesh(m.geometry, blind); x.renderOrder = -1; x.frustumCulled = false; return x; }), lBar = new THREE.Mesh(new THREE.BufferGeometry(), bar); lBar.frustumCulled = false; lHold.add(lBar); lFig.add(lMus, lCtx, lHold); lPivot.add(lFig); last.add(lPivot);
    const over = () => { const [from] = hold; lFig.position.copy(LIFT_AT).negate(); lPivot.rotation.copy(pivot.rotation); lPivot.scale.copy(pivot.scale); lMus.geometry = muscle.geometry; lCtx.geometry = ctx.geometry; lBar.geometry = from.children[0].geometry; lHold.position.copy(from.position); lHold.scale.copy(from.scale); renderer.clearDepth(); renderer.render(last, cam); };
    lift = { over, nervesFor, cordBent, kit, HM, HI, hold, of: (g, how = liftOn) => { const m = pose(g.muscleGeo, how), c = pose(g.ctxGeo, how); return m && c ? { muscleGeo: m, ctxGeo: c } : null; },
      steel: (p) => { const k = height / (p.cm / 100), key = `${p.wx},${p.cm},${liftKg}`; let one = bars.get(key); if (!one) { const made = barMade(key, { three: THREE_URL, grip: kit.GRIP.on[0] * p.wx / k, marks, kg: liftKg }); if (!made) return null; const mesh = kit.makeBar(THREE, bar, made), low = new THREE.Mesh(mesh.geometry, under); low.renderOrder = -1; low.frustumCulled = false; const seen = new THREE.Mesh(mesh.geometry, through); seen.renderOrder = 4; seen.frustumCulled = false; const both = new THREE.Group(); both.add(low, seen); bars.set(key, one = [mesh, both]); } return one; },
      bar: (p) => { const k = height / (p.cm / 100), one = lift.steel(p); hold.forEach((g, i) => { if (g.children[0] !== one[i]) { g.clear(); g.add(one[i]); } g.position.set(0, kit.GRIP[liftOn][1], kit.GRIP[liftOn][2]); g.scale.set(k / p.wx, k, k / p.wx); g.visible = true; }); }, wide: (p) => kit.HALF * height / (p.cm / 100) };
    dirty = true; kick(); }).catch(() => { liftWait = false; }); };
  /* where the figure stands on its pivot: as always, or in the lift, with its head and the brain in it carried along as one piece */
  const liftSharp = (on) => { if (!inOver) setPr(on ? DPR_OPEN : DPR); };
  /* It never stops turning (Marcus, 2 Jan: "not stop but just have fluid continuous turning … always smooth Aura speed"): from the first grain until you are yourself
     again the figure goes at the idle turn every figure has, IDLE, in Aura too. Before, it went once round in 2 s and stood still at the front and at the side.
     body and lift: where you stand, and where you stand with the bar. They turn together, the lift some way behind, so it comes up from the one side, goes by straight
     ahead and ends from the other side, LAST; that way between the two only the dust goes. home: on the way back you come to rest facing forward */
  const IDLE = 0.006 /* rad in 16.7 ms */, LAST = 1.45 /* 83 degrees: further round the near plates hide you */, near = (by) => { const to = Math.abs(by); return to < 0.85 ? to : 0.85 + 0.35 * Math.tanh((to - 0.85) / 0.35); } /* how far aside you come closer: softly to a stop, or the plates rushed at you */; let roll = null;
  const rollOn = (ms) => { if (!roll) return; if (!liftKeep && !morph) { roll = null; return; } if (drag || steered) { const by = angle - (liftOn ? roll.lift : roll.body); roll.lift += by; roll.body += by; return; }
    roll.v += (1 - roll.v) * (1 - Math.exp(-ms / 260)); const by = IDLE * Math.min(50, ms) / 16.7 * roll.v; roll.lift += by; if (roll.home) roll.body = roll.home(morph?.u ?? 1); else roll.body += by; angle = liftOn ? roll.lift : roll.body; speed = 0; dirty = true; };
  let lifted = ''; const standAs = (p, up) => { const on = up ? liftOn : ''; if (lifted === '?' && lift && !on) for (const g of lift.hold) g.visible = false; if (on) { lift.bar(p); LIFT_AT.set(...AT[on]); } FIST.value = on ? 1 : 0; if (on === lifted && !(on && brain.fig && brain.fig.matrixAutoUpdate)) return; lifted = on; for (const f of [fig, dFig]) f.position.copy(on ? LIFT_AT : center).negate(); if (!on && lift) for (const g of lift.hold) g.visible = false;
    if (brain.fig) { brain.fig.matrixAutoUpdate = brain.solid.matrixAutoUpdate = !on; if (on) { brain.fig.matrix.makeTranslation(-LIFT_AT.x, -LIFT_AT.y, -LIFT_AT.z).multiply(lift.HM[on]); brain.solid.matrix.copy(lift.HI[on]); } else { brain.fig.position.copy(center).negate(); brain.solid.position.set(0, 0, 0); } brain.fig.matrixWorldNeedsUpdate = true; } };
  const useGeo = (p) => { let g = geoFor(p.shape, p.fem); if (!g) return false; const up = lifting(p); if (up) { if (!lift) { liftLoad(); return false; } g = lift.of(g); if (!g || !lift.steel(p)) return false; } standAs(p, up); muscle.geometry = g.muscleGeo; ctx.geometry = g.ctxGeo; for (const m of dMeshes) m.geometry = m.userData.ctx ? g.ctxGeo : g.muscleGeo; for (const b of breasts) b.visible = p.fem && WOMAN_CHEST; return true; };
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c4, 2.2)); const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(2, 3, 4); scene.add(sun);
  // The sheet that covers the page while a figure is open.
  const veilMat = new THREE.MeshBasicMaterial({ color: '#FAF9F5', transparent: true, depthTest: false, depthWrite: false });
  const veilScene = new THREE.Scene(); veilScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), veilMat)); const veilCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /* what stands there already fades towards the page behind it, as one: a ghost, never dots or see-through muscles */
  const ghostMat = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
  const ghostScene = new THREE.Scene(); ghostScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ghostMat));

  const FOV = 30, TAN = Math.tan(FOV * Math.PI / 360), WIDE = 0.406; // WIDE: the body's width over its height, arms included
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.01, 100);
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  let hostEl = null, hostW = 0, hostH = 0, W = 0, H = 0, inOver = false;
  // Feet. Toes that point at you are nearer the eye and land a few pixels under the slot, where they were cut flat.
  // So in its slot the canvas is taller than the slot by BLEED of its height and the picture simply goes on down
  // there (same figure, same size, same place), on top of what lies under it. Taps still belong to the slot only:
  // the canvas lets them through and the slot listens, so whatever lies under the feet stays tappable.
  const BLEED = 0.08; let bleedPx = 0;
  const fit = () => { measured = false; const inHost = !inOver; canvas.style.bottom = inHost ? 'auto' : ''; canvas.style.height = inHost ? `calc(100% + ${bleedPx}px)` : ''; canvas.style.pointerEvents = inHost ? 'none' : ''; canvas.style.zIndex = inHost ? '1' : ''; };
  const bleedAt = (r) => Math.round(bleedPx * (1 - r.e));
  let people = [], slots = [], ts = [];
  // A build or level-up that ends clears itself from whoever wears it now: a redraw mid-build hands the same effect to
  // a new person object, and clearing only the old one left the new one drawing in the build mode for good.
  const clearFx = (fx) => { for (const one of people) if (one.fx === fx) one.fx = null; };
  document.addEventListener('exodiacalm', () => kick()); // calm (below): the spin eases to a stop; back: it eases in again
  let angle = 0.5, speed = reduced.matches ? 0 : 0.05, hold = false, drag = null, open = -1, handZoom = 1, tiltX = 0;
  /* 3D view (Marcus, 19 Dec: the screen as a window, steered by your head through the camera): the eye moves with your
     head and the picture is drawn for that eye through the figure's box, which stays put like a window frame (an
     off-axis frustum, Johnny Lee's head tracking). x, y: head left/right, up/down, about -1..1; z: nearer below 1. */
  const eye = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, amt: 0, to: 0 };
  let steered = false; /* the hands or the tilt hold the figure right now */
  let aimA = null, aimZ = null, vA = 0, vAim = 0, lastAim = 0, aimAt = 0, steerAt = 0, steerGap = 33, panY = 0; /* panY: the camera raised (or lowered) to a muscle picked by hand, in world units */ /* steer(): where the hands want the figure, and how often they say so (ms) */
  let selGroup = 0; const sel = U.uSel.value;
  /* The brain in the head (brain3d.js, loaded when the app asks): on: in the brain (0 to 1), dark: how far the smoke has
     closed in, sel: the picked part, lit: muscles a training note is about. cam: where the camera goes while in it. */
  let shotAt = null, shotStand = null; /* down: how far under the middle it stands, as a part of the picture's height */ const clockNow = () => shotAt ?? performance.now(); /* a figure that is being filmed for a video runs on the video's clock (shoot) */
  const brain = { rooms: new Map(), made: null, scene: null, fig: null, pivot: null, solid: null, on: 0, onTo: 0, onFrom: 0, onT: 1, dark: 0, darkTo: 0, sel: null, bead: -1, beadWas: -1, beadK: 1, w: new Float32Array(9), hov: -1, hovW: new Float32Array(9), hovK: 0, any: 0, lit: [], litW: new Float32Array(16), zoom: 1, y: 0.8, fy: 0.5, fx: 0.5, wave: -1, hits: new Float32Array(9), view: 'brain', reach: 1, shift: 0, cz: 0, cy: 0, cfx: 0, cfy: 0, rest: null, shown: false, restWas: false, line: 0.1, grow: 1, live: null, at: 0, home: 0, flesh: 0, fleshTo: 0, bare: 0, bareTo: 0, card: false, pageNight: false, glow: 0, glowTo: 0, show: null, showTo: 0, named: null, said: null, paris: null, tour: null, tourAt: 0, tallTo: 0.3, turnV: 0, near: 0, dive: 0, at3: null };
  /* The brain is dust and light on black: twice the screen's own points is as sharp as the eye sees there, and half the work of
     three. A phone that still drops frames on the way in goes one step lower and remembers it. */
  /* how far to turn to see a part: its own side, or the nearer one when it is on both */
  const TOUR_MOST = 2.1;
  const partFace = (part) => brain.made?.faceOf(part, angle) ?? 1.2;
  /* Never drawn less sharp: not while it opens or turns, not under the finger, not when the phone lags (Marcus, 28 Dec: "Dont draw less sharp").
     Before, a moving figure went into a smaller picture laid over the canvas; on the iPhone that picture was too small, and the body was cut off
     and smeared to the edges. There is one picture now, the canvas itself. Lag is won back elsewhere. tools/smear-check.cjs holds it. */
  const brainPr = () => Math.min(DPR_OPEN, 2), setPr = (v) => { if (v === asked) return; asked = v; W = H = 0; size(); dirty = true; };
  const gl = renderer.getContext(), port = (x, y, w, h) => renderer.setViewport(x, y, w, h), cut = (x, y, w, h) => renderer.setScissor(x, y, w, h);
  const pace = { n: 0, slow: 0, worst: 0, last: null, quick: false };
  const INK = { day: new THREE.Color('#3A3633'), hull: new THREE.Color('#4F4A45'), night: new THREE.Color(theme('--bodySkin', '#F1EEE7')), room: new THREE.Color(theme('--room', '#141413')) }, NIGHT = new THREE.Color(), PAPER = new THREE.Color(theme('--bg', '#FAF9F5'));
  // Picking muscles for a plan (Train together): pickOn eases to pickTo; face turns everyone to one side and holds.
  let plainFin = 0; // the finish of a muscle with no colour (dev colours)
  let pickOn = 0, pickTo = 0, face = null, faceAsked = null, pickSpin = false; // pickSpin: the see-through view keeps turning (Focus)
  let pageMoved = -999; for (const kind of ['scroll', 'touchstart', 'touchmove', 'wheel', 'keydown']) addEventListener(kind, (event) => { if (kind !== 'scroll' && hostEl?.contains(event.target)) return; /* a finger on the figure turns it, it doesn't move the page */ pageMoved = performance.now(); }, { passive: true, capture: true });
  let raf = 0, lastT = 0, lastDraw = 0, dirty = true, onScreen = false, dead = false, lastTap = null;
  // Small timed animations (a muscle building up), stepped in tick() with everything else.
  const NO_GROW = new Array(16).fill(0), anims = [], sm = (u) => u * u * (3 - 2 * u);
  let dustGo = 0; // the latest scatter or gather; an older one stops moving the bodies
  // steady: the animation counts only frames it gets, each at most 34 ms, so a busy moment (Aura starting, the page
  // redrawing) slows it down instead of skipping it: a person forming from dust always plays all the way (Marcus, 30 Nov).
  const run = (ms, step, done, steady = false) => { anims.push({ t0: null, ms: reduced.matches ? 1 : ms, step, done, steady, el: 0, last: null }); kick(); return anims.at(-1); };

  // Where each person stands in the host: one row, feet on one line, the tallest as big as the host allows. A tall host
  // (everyone full screen on a phone, Marcus 29 Nov) takes two rows when that makes them bigger; a gap under the
  // top row leaves room for its names, and a strip at the top for the headline that floats there.
  let rows = 1, rowsSent = 1;
  const NAME_GAP = 26, HEAD_GAP = 40;
  const layout = () => {
    const n = people.length; slots = [];
    if (!n || hostW < 2 || hostH < 2) return;
    // Columns by weight: everyone 1, except someone set bigger (you, while picking muscles).
    // Aura's entrances: someone not in yet takes no room and someone arriving takes more as they come, so the first
    // stands in the middle and the others slide aside smoothly to make room for each new one.
    const room = (p) => (p.zoom || 1) * (p.appear === undefined ? 1 : sm(Math.min(1, p.appear * 1.6)));
    const fits = (r) => { const cols = Math.ceil(n / r); return Math.min((hostH - (r > 1 ? HEAD_GAP + (r - 1) * NAME_GAP : 0)) / r / (height * 1.04), hostW / cols / (height * WIDE)); };
    rows = n >= 3 && fits(2) > fits(1) * 1.08 ? 2 : 1;
    // Rows share the height by who is in them: a row nobody has reached yet in Aura takes none, so the first person
    // stands big in the middle, and each row grows smoothly as its people arrive.
    const perRow = Math.ceil(n / rows), groups = Array.from({ length: rows }, (_, row) => people.slice(row * perRow, (row + 1) * perRow));
    const weights = groups.map((group) => Math.max(...group.map(room))), sumW = Math.max(1e-6, weights.reduce((a, b) => a + b, 0));
    const gap = rows > 1 ? NAME_GAP * Math.min(...weights) : 0, top = rows > 1 ? HEAD_GAP : 0, free = hostH - top - gap * (rows - 1);
    const maxCm = Math.max(...people.map((p) => p.cm));
    let y = top;
    groups.forEach((group, row) => {
      const rowH = Math.max(1, free * weights[row] / sumW), total = Math.max(1e-6, group.reduce((sum, p) => sum + room(p), 0));
      let x = 0;
      for (const p of group) { const colW = Math.max(1, hostW * room(p) / total);
        const ppuMax = Math.min(rowH / (height * 1.04), colW / (height * WIDE * (n > 1 ? 1 : 1.04))), foot = (rowH - height * ppuMax) / 2; // px from the row's bottom to the soles
        const ppu = ppuMax * p.cm / maxCm; slots.push({ x, y, w: colW, h: rowH, ppu, cy: -height / 2 + (rowH / 2 - foot) / ppu }); x += colW; }
      y += rowH + gap;
    });
  };
  // Sizes are read only after something could have changed them (attach, open, close, a resize), never every frame:
  // reading them each frame made the browser lay out the whole page 120 times a second while you turned a body.
  let measured = false, overW = 0, overH = 0;
  /* Sharper than the screen on a good computer (RICH), for smooth edges and lines: drawn up to twice as large each way and shown smaller. Only
     where this computer has just shown that it has the time: a few ordinary pictures of the calm figure are timed to their last point (tried),
     and a size is taken when even then a picture is ready well before the next one is due. What was found is kept for that size, so it opens
     sharp the next time; if it ever falls behind, it goes back to the screen's own sharpness and stays there (watch).
     Never in the brief or the Wrapped (story): there everything moves to the song, and not one picture may be late. */
  const MOST = 14e6, IN_TIME = 8, found = new Map(), times = []; let tired = false;
  const sizeKey = () => `${W},${H},${asked},${brain.onTo ? 1 : 0}`, finerBy = () => (RICH && !tired && !story?.() && found.get(sizeKey())) || 1;
  const trying = () => RICH && !tired && shotAt === null && !filming && !brain.thin && !story?.() && people.length > 0 && stillOn && !found.has(sizeKey());
  const tried = (ms) => { times.push(ms); if (times.length < 6) return; const own = Math.min(...times); times.length = 0; /* the first ones also wait for what was under way */
    const by = [2, 1.5].find((k) => W * H * (asked * k) ** 2 <= MOST && own * k * k <= IN_TIME) || 1; found.set(sizeKey(), by); if (by > 1) { W = H = 0; size(); dirty = true; } };
  const size = () => {
    if (!measured) {
      measured = true;
      if (hostEl) { const w = hostEl.clientWidth, h = hostEl.clientHeight; if (w !== hostW || h !== hostH) { hostW = w; hostH = h; bleedPx = Math.round(h * BLEED); fit(); layout(); dirty = true; } }
      if (inOver) { overW = over.clientWidth; overH = over.clientHeight; }
    }
    const w = inOver ? overW : hostW, h = inOver ? overH : hostH + bleedPx;
    if (w > 0 && h > 0 && (w !== W || h !== H)) { W = w; H = h; pr = asked * finerBy(); renderer.setDrawingBufferSize(W, H, pr); dirty = true; }
  };
  // The rectangle, zoom and camera height of person i right now, between their place in the row and the whole screen.
  /* duo(): the two of them come out of one body: from the whole room to each their own half, so many of the way (0 to 1) */
  let duo = null;
  const duoPlace = (i) => { const k = sm(duo.k), w0 = inOver ? W : hostW, h0 = inOver ? H : hostH, air = inOver ? 1.18 : 1.04, share = 0.6, one = Math.min(h0 / (height * air), w0 / (height * WIDE * air)), half = Math.min(one * 0.88, w0 * share / (height * WIDE * 1.12)), w = w0 * (1 - (1 - share) * k), ppu = one + (half - one) * k, gap = duo.gap = Math.min(w0 * 0.2, height * WIDE * half * 0.52); /* close to each other on a wide screen too */ /* turned towards each other they are narrower, so each has more than half of the room */
    return { x: (w0 - w) / 2 + (i ? 1 : -1) * gap * k, y: 0, w, h: h0, ppu, cy: height * (0.086 * k - 0.012), /* a little lower: their names stand over the heads */ e: inOver ? 1 : 0 }; };
  /* in the lift the bar has to fit, and the camera stands straight before the glutes at every zoom */
  const liftPlace = (i, how = liftOn) => { const s = slots[i], p = people[i]; if (!s) return null; const e = ease(ts[i] || 0); let ox = 0, oy = 0; if (inOver && hostEl && e < 1) { const at = hostEl.getBoundingClientRect(); ox = at.left; oy = at.top; }
    const whole = lift ? lift.wide(p) : 1, turnedTo = liftKeep || morph ? near(morph ? morph.fit : angle) : 0, side = Math.abs(Math.sin(turnedTo)), along = Math.abs(Math.cos(turnedTo)); let half = whole;
    /* turned aside in the Wrapped the bar takes less room, so you come closer as it turns: its near end, as much larger as it is nearer */
    const fits = (w, h, air) => { const tall = h / ((how === 'top' ? 1.9 : 1.66) * air); let ppu = Math.min(tall, w / (2 * whole * air)); half = whole; if (side > 0.001) for (let n = 0; n < 6; n++) { const d = h / 2 / (ppu * TAN); half = Math.max(0.36 * height / 1.82, (whole * along + 0.23 * height / 1.82 * side) * d / Math.max(d * 0.3, d - whole * side)); ppu = (ppu + Math.min(tall, w / (2 * half * air))) / 2; } return ppu; }, a = fits(s.w, s.h, 1.05), b = e > 0 ? fits(W, H, 1.09) : a;
    const at = (ox + s.x) * (1 - e), wideOn = s.w + (W - s.w) * e, ppu = e > 0 ? a * Math.pow(b / a, e) : a, left = (liftKeep || morph) && liftEdge ? Math.min(0, liftEdge - at - wideOn / 2 - half * ppu) : 0;
    return { x: at + left, y: (oy + s.y) * (1 - e), w: wideOn, h: s.h + (H - s.h) * e, ppu, cy: 0, e }; };
  const place = (i) => {
    /* between the two places while the dust goes from one to the other, so nothing jumps: with a bar beside you you stand smaller */
    if (morph && people.length === 1) { const a = placeUp(i), b = liftPlace(i, 'top'), k = morph.k, to = (one, two) => one + (two - one) * k; return a && b && { x: to(a.x, b.x), y: to(a.y, b.y), w: to(a.w, b.w), h: to(a.h, b.h), ppu: a.ppu * Math.pow(b.ppu / a.ppu, k), cy: to(a.cy, b.cy), e: a.e }; }
    return lifting(people[i]) ? liftPlace(i) : placeUp(i); };
  const placeUp = (i) => {
    if (duo && people.length === 2) return duoPlace(i);
    const s = slots[i]; if (!s) return null;
    const e = ease(ts[i] || 0); let ox = 0, oy = 0; if (inOver && hostEl && e < 1) { const r = hostEl.getBoundingClientRect(); ox = r.left; oy = r.top; } /* fully open its place on the page doesn't count: asking for it many times a picture made the phone lay out the page each time */
    const p = people[i], fly = p && p.appear !== undefined && p.enterFrom ? p.enterFrom * Math.pow(1 - p.appear, 3) * hostW * 0.8 : 0;
    const slide = p && p.slideX ? p.slideX * (p.slideK ?? 1) : 0, dip = p && p.dip ? 1 - 0.28 * p.dip : 1; /* swapping places: see setPeople */
    if (e <= 0) return { x: ox + s.x + fly + slide, y: oy + s.y, w: s.w, h: s.h, ppu: s.ppu * dip, cy: s.cy, e };
    const ppu1 = Math.min(H / (height * 1.18), W / (height * WIDE * 1.18));
    return { x: (ox + s.x) * (1 - e), y: (oy + s.y) * (1 - e), w: s.w + (W - s.w) * e, h: s.h + (H - s.h) * e, ppu: s.ppu * Math.pow(ppu1 / s.ppu, e), cy: s.cy + (-height * 0.012 - s.cy) * e, e };
  };
  /* Where the camera looks at a zoom (Marcus, 2 Dec: "too much space above the head; zoom into the middle part until
     we get too close"): while the whole figure fits it stays as laid out, only nudged so head and feet stay in view; once
     it's bigger than the view the camera sits on the torso (shoulders to hips, where the muscles are), never past the
     head or the feet. Continuous at the moment it stops fitting, so zooming never jumps. */
  /* Once head and feet can't both stay in, the camera moves to the picked muscle (Marcus, 2 Dec, late), easing over as
     you zoom; with nothing picked it's the torso. */
  const pickMid = () => { const ud = muscle?.geometry?.userData; if (lifted) return selGroup && ud?.mid ? (ud.mid[selGroup] - LIFT_AT.y) / (height / 2) : 0; return selGroup && ud?.lo ? ((ud.lo[selGroup] + ud.hi[selGroup]) / 2 - center.y) / (height / 2) : 0.24; };
  const frameY = (r, z) => { if (morph) return r.cy; if (lifting(people[0])) return poi * height / 2 * z * sm(Math.min(1, Math.max(0, (z - 1) / 0.8))); const B = height / 2 * z * 1.03, V = r.h / 2 / r.ppu, lo = B - V, hi = V - B;
    return lo <= hi ? Math.max(lo, Math.min(hi, r.cy)) : Math.max(hi, Math.min(lo, poi * B)); };
  let poi = 0.24; /* eased towards pickMid() in tick, so picking another muscle while zoomed glides there */
  /* Several people (3 Dec: "somebody starts flying higher than others when you zoom"): the zoom's framing is worked
     out once, on the tallest, and moves everyone by the same amount on screen, so feet stay on one floor line. */
  const camY = (r) => { if (shotStand) return r.cy * handZoom + shotStand.down * r.h / r.ppu; const y0 = camY0(r), k = sm(Math.min(1, brain.on * 1.8)); return k > 0 && r.e > 0 ? y0 + (((brain.cy - center.y) * handZoom - (0.5 - brain.cfy) * r.h / r.ppu) - y0) * k : y0; };
  const camY0 = (r) => { if (open >= 0 || people.length < 2) return frameY(r, handZoom);
    let t = 0; people.forEach((p, i) => { if (p.cm > people[t].cm) t = i; }); const rt = place(t); if (!rt) return frameY(r, handZoom);
    return r.cy + (frameY(rt, handZoom) - rt.cy) * rt.ppu / r.ppu; };
  /* the brain itself stands in the middle, whichever way the head is turned */
  const midOut = () => (W >= 1024 ? people[Math.max(0, open)]?.wx || 1 : 1) * handZoom * (-0.014 - center.z) * Math.max(0, 1 - brain.line * 5), midX = () => midOut() * Math.sin(angle);
  /* beside the window's middle a thing nearer to you is drawn further out: without this the head swayed 3 px over the box as it turned (28 Dec) */
  const midNear = (d) => 1 - midOut() * Math.cos(angle) * Math.cos(tiltX) / d;
  /* Tilted (the phone or the hands), the head would swing out of the picture: the camera follows it, up or down and in depth. */
  const tipped = () => { if (!(brain.on > 0) || !tiltX) return { y: 0, z: 0 }; const up = (brain.cy - center.y) * handZoom, deep = Math.cos(angle) * (-0.014 - center.z) * handZoom * Math.max(0, 1 - brain.line * 5); return { y: up * (Math.cos(tiltX) - 1) - deep * Math.sin(tiltX), z: up * Math.sin(tiltX) }; };
  let tipZ = 0;
  /* On the way along a line the camera goes with the light: at3 is where it is in the brain, dive how far the camera has gone in
     (0 to 1). diveAt: that place in the world, as the figure stands now. */
  const diveZoom = () => 1 + (W < 700 ? 1.5 : 1.1) * brain.dive, diveV = new THREE.Vector3();
  const diveAt = () => { const wide = (people[Math.max(0, open)]?.wx || 1) * handZoom, x = (brain.at3.x - center.x) * wide, y = (brain.at3.y - center.y) * handZoom, z = (brain.at3.z - center.z) * wide, sa = Math.sin(angle), ca = Math.cos(angle), deep = ca * z - sa * x, st = Math.sin(tiltX), ct = Math.cos(tiltX); return diveV.set(ca * x + sa * z, ct * y - st * deep, st * y + ct * deep); };
  const diveAim = (tipY) => { if (brain.dive < 0.001 || !brain.at3 || !(brain.on > 0)) return; const at = diveAt(), k = 0.9 * brain.dive; cam.position.x += (at.x - midX()) * k; cam.position.y += (at.y - (brain.cy - center.y) * handZoom - tipY) * k; };
  const aim = (r) => { const d = r.h / 2 / (r.ppu * TAN), tip = r.e > 0 ? tipped() : { y: 0, z: 0 }; tipZ = tip.z;
    cam.aspect = r.w / r.h; cam.near = Math.max(0.01, d + tipZ - height * handZoom); cam.far = d + tipZ + height * handZoom; cam.position.set(brain.on > 0 && r.e > 0 ? (0.5 - brain.cfx) * r.w / r.ppu * midNear(d) + midX() : 0, camY(r) + panY + tip.y, d + tipZ); diveAim(tip.y); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  /* The 3D view's eye: after aim() and any view offset, the picture is redrawn for an eye moved with your head, through
     the same window (the drawn area on the z = 0 plane), so the frame stays put and what's behind it shifts like a real
     window. With the head centred this is exactly the normal camera. Px edges of the drawn area, from the frame's corner. */
  const offAxis = (r, x0, y0, x1, y1) => { if (eye.amt < 0.001) return;
    const S = r.h / 2 / r.ppu, cy = cam.position.y, d = cam.position.z - tipZ, a = eye.amt;
    const ex = eye.x * S * 1.15 * a, ey = eye.y * S * 0.9 * a, dz = d * (1 + (Math.max(0.6, Math.min(1.6, eye.z)) - 1) * 0.7 * a);
    const n = Math.max(0.01, dz - height * handZoom * 1.2), far = dz + S * 2.6 + height, k = n / dz;
    const L = (x0 - r.w / 2) / r.ppu - ex, R = (x1 - r.w / 2) / r.ppu - ex, T = cy - (y0 - r.h / 2) / r.ppu - (cy + ey), B = cy - (y1 - r.h / 2) / r.ppu - (cy + ey);
    cam.position.set(cam.position.x + ex, cy + ey, dz + tipZ); cam.near = n; cam.far = far; cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective(L * k, R * k, T * k, B * k, n, far); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
  const roomFor = (r, on) => { room.visible = on && eye.amt > 0.01; if (!room.visible) return;
    const S = r.h / 2 / r.ppu, Wd = r.w / 2 / r.ppu; room.scale.set(Wd, S, S * 2.4); room.position.set(0, cam.position.y, 0); /* aim() just put the camera at the frame's middle */ room.material.uniforms.uA.value = 0.16 * eye.amt; };
  const AWAY = new THREE.Vector3();
  const show = (i) => {
    const r = place(i); if (!r || r.w < 1 || r.h < 1 || r.x > W || r.y > H || r.x + r.w < 0 || r.y + r.h < 0) return;
    const p = people[i], s = slots[i];
    if (p.appear !== undefined && p.appear <= 0.002) return; // not in yet (Aura, before the drop)
    if (lifting(p) && !useGeo(p)) return; // on its way into the lift
    if (!geoFor(p.shape, p.fem)) return; // their shape is still being built in the background
    aim(r); const bl = bleedAt(r); if (bl) cam.setViewOffset(r.w, r.h, 0, 0, r.w, r.h + bl); else if (cam.view) cam.clearViewOffset();
    // Coming in (Aura, before the drop): flying in from the side (place() moves it), growing a little to its size
    // and slowing into place. Never past its size, no bounce (Marcus, 28 Nov: Iron Man, not a cartoon).
    const grow = p.appear === undefined || p.dust ? 1 : 0.9 + 0.1 * (1 - Math.pow(1 - p.appear, 3));
    // Forming from dust (Aura's entrance, Marcus 29 Nov): the particles settle onto the body, feet first, and the solid
    // body fades in under them as they arrive.
    const mo = people.length === 1 ? morph : null, dusting = Boolean(mo) || (p.dust && p.appear !== undefined && p.appear < 1), solid = mo ? mo.solid : dusting ? sm(Math.min(1, Math.max(0, (p.appear - 0.55) / 0.42))) : 1; /* eased, so the body never pops in under the grains */
    U.uAlpha.value = solid; muscle.visible = solid > 0.002;
    const facing = angle + (duo ? (i ? -1 : 1) * duo.turn * sm(Math.min(1, duo.k * 1.3)) : 0), slim = duo && !i ? 1 - 0.13 * sm(duo.k) : 1; /* slim: you in January, beside who you are now (Marcus, 30 Dec: "this new one is obviously bigger, wider") */
    pivot.rotation.y = facing; pivot.rotation.x = leanX(p); pivot.scale.set(p.wx * slim * grow * handZoom, grow * handZoom, p.wx * slim * grow * handZoom); useGeo(p); if (mo) { AWAY.copy(center).lerp(mo.at, mo.k).negate(); fig.position.copy(AWAY); dFig.position.copy(AWAY); }
    U.uPal.value = p.pal; U.uFin.value = p.fin; U.uMet.value = p.met; U.uBulk.value = p.bulk; LU.uHas.value = p.fx?.plain ? p.has.map((v, g) => (p.fx.on[g] ? 0 : v)) : p.has; // the drawing layer leaves a muscle in a build plain until it's built
    { const fx = p.fx, ud = muscle.geometry.userData; U.uGrowLo.value = fx && fx.body ? BODY_LO : ud.lo; U.uGrowHi.value = fx && fx.body ? BODY_HI : ud.hi; U.uGrowOn.value = fx ? fx.on : NO_GROW; U.uGrowT.value = fx ? fx.t : 2; U.uGrowS.value = fx ? fx.s : -1; U.uShine.value = fx?.shine || 1; U.uGrowPlain.value = fx?.plain ? 1 : 0; U.uGrowDir.value = fx?.body ? fx.dir || 0 : 0; U.uGrowN.value = fx?.body ? 240 : 24; U.uGrowK.value = fx ? fx.k : 0; U.uPrevOn.value = fx?.keep || NO_GROW; if (fx?.keepColor && fx.keep) U.uPrev.value.forEach((one) => one.copy(fx.keepColor)); }
    { const hb = ctx.geometry.userData.head, hc = HEADS[p.head]; HU.uHead.value = hb && hc && HU.tMark.value ? 1 : 0;
      if (HU.uHead.value) { HU.uHeadFill.value.set(hc[0]); HU.uHeadLine.value.set(hc[1]); HU.uHeadBox.value.set(hb[0], hb[1] + (hb[2] - hb[1]) * 0.5, p.headMark ? 1 : 0, hb[3] * 0.98); HU.uHeadZ.value = hb[4]; HU.uHeadFin.value = p.head === 'blue' ? Math.max(...p.fin) : 0;
        HU.uHeadLook.value = p.headLook && HU.tCrest.value ? 1 : 0; HU.uHeadC.value.set(hb[0], hb[1] + (hb[2] - hb[1]) * 0.5, (hb[5] + hb[6]) / 2); } }
    // The drawing replaces the rest of the body for up to seven people (a picked muscle, or picking for a plan); more fade to plain.
    // An opened figure always gets the drawing, however many stand in the row (r.e rises as it opens).
    // Picking muscles for a plan: each person shows the muscles they'll train, solid, the rest as the drawing.
    const cardN = brain.card ? 1 - sm(Math.min(1, r.e * 2)) : 0; /* on a dark card the body is lines of light too */
    const glow = brain.made && mineAt(i) ? sm(brain.glow) : 0; /* the brain picked in the whole body: every muscle steps back, brain, cord and nerves light up */
    U.uPick.value = brain.on > 0.001 ? p.pick.map((v, g) => Math.max(v * (1 - sm(Math.min(1, brain.on * 1.3))), brain.litW[g], g && p.has[g] ? brain.flesh : 0)) : p.pick; /* flesh: Anatomy is on in the whole body in the dark, every muscle solid in its colour (Marcus, 26 Dec); one with no level that day has no colour and is see-through, as on every page (29 Nov): solid it looked black (28 Dec) */ U.uFlesh.value = brain.flesh > 0 && (brain.on > 0.001 || pickOn < 1) ? 1 : 0;
    /* on a page the same (Marcus, 27 Dec): with Anatomy on beside CNS the muscles stay as they stood there; turned off by itself they step back too */
    const bare = brain.made && mineAt(i) && !p.fx ? sm(brain.bare) : 0, away = Math.max(glow * (1 - brain.flesh), bare * (1 - glow * brain.flesh));
    U.uPickOn.value = Math.max(pickOn, brain.on, cardN, glow, bare); if (cardN + glow + bare > 0.001 && brain.on < 0.001) U.uPick.value = p.pick.map((v, g) => (g ? v * pickOn + 1 - pickOn : v) * (1 - cardN) * (1 - away));
    const book = people.length <= 7 ? 1 : r.e, f = book * Math.max(sel.y, sel.w, pickOn, brain.on, cardN, glow, bare);
    /* the brain with its cord is drawn where it lives (the card on Home, in the brain) and where it was turned on; anywhere else it is off (Marcus, 25 Dec) */
    const seen = brain.made && mineAt(i) ? (brain.thin || brain.on > 0 || brain.onTo || brain.stay ? 1 : glow) : 0;
    GILT.value = nightOf(r);
    const dk = nightOf(r), onDark = brain.pageNight ? (1 - cardN) * (1 - brain.dark) : 0; if (brain.made || onOpen) { BARE.value = sm(Math.min(1, dk * 1.6)) * seen; const lineN = NIGHT.copy(INK.night).lerp(INK.room, 1 - Math.max(brain.line, cardN * 0.22, PAGE_LINE * onDark)); LU.uInk.value.copy(INK.day).lerp(lineN, dk); hullMat.uniforms.uInk.value.copy(INK.hull).lerp(lineN, dk); } U.uBook.value = book;
    /* in the brain with no muscle lit: no muscle to draw; and dark, with only the brain and its cord in view: no body at all */
    const unlit = brain.made && brain.on > 0.999 && f > 0.998 && !sel.y && !sel.w && !brain.litW.some((v) => v > 0.004) && brain.flesh < 0.004 && !people.some((q) => q.appear < 1), alone = unlit && brain.dark >= 0.98 && brain.line < 0.02;
    brain.unlit = unlit;
    ctxMat.opacity = 1 - f; HU.uDissolve.value = solid; ctx.visible = f < 0.998 && solid > 0.002; breastMat.opacity = 0.85 * (1 - f) * solid;
    const cloud = mo ? mo.cloud : dusting ? dustFor(muscle.geometry, ctx.geometry) : null; for (const d of dustAll) d.visible = false;
    if (mo) { const du = mo.cloud.material.uniforms; du.uInk.value.copy(LU.uInk.value); du.uT.value = mo.t; du.uA.value = mo.grains; if (roll) du.uTurn.value.set(roll.body - angle, roll.lift - angle, -AWAY.x, -AWAY.z); else du.uTurn.value.set(0, 0, 0, 0); du.uSize.value = Math.max(1.1, 1.5 * pr); du.uRes.value.set(W * pr, H * pr); du.uEdge.value = 30 * pr; du.uPal.value = p.pal; du.uHas.value = p.has; }
    else if (cloud) { const du = cloud.material.uniforms; du.uT.value = p.appear; du.uSize.value = Math.max(1.1, 1.5 * pr); du.uStream.value = p.dustStream ? 1 : 0; du.uSrc.value.copy(p.dustSrc || center); du.uArc.value = height * 0.22; du.uRes.value.set(W * pr, H * pr); du.uEdge.value = 90 * pr; /* a wide soft edge: grains fade in from the edge of the figures' space, never a cut line */ du.uPal.value = p.pal; du.uHas.value = p.has; }
    // Both sides only where it's seen up close (one person, or opened); a row of many keeps the cheaper front side.
    muscleMat.side = people.length <= 3 || r.e > 0 ? THREE.DoubleSide : THREE.FrontSide;
    // Fibre spacing is fixed on the body (about 2.4 px on a figure in the row), so opening a figure zooms into it.
    // Small figures (a row of seven) get the spacing of a 380 px one: finer than the screen, so it melts to a tone.
    // Opened, the spacing follows the zoom most of the way, so a figure that fills the screen shows about twice
    // as many fibres as in the row instead of the same ones drawn thicker.
    U.uFreq.value = Math.max(s.ppu * Math.pow(r.ppu / s.ppu, 0.75), 380 / height) / Math.max(2.4, 3.4 / pr);
    U.uQ.value.x = Math.max(0.45, Math.min(1, (r.ppu * height - 90) / 200));
    const y = H - r.y - r.h - bl; port(r.x, y, r.w, r.h + bl); cut(r.x, y, r.w, r.h + bl); const bust = brain.thin && !inOver && ts.every((t) => !t); if (bust) cut(0, H * (1 - BUST), W, H * BUST);
    // Zoomed in with your hands: drawn over the whole canvas, so a bigger figure is never cut off by its own box.
    const wide = handZoom > 1.001 || Math.abs(leanX(p)) > 0.01, vw = wide ? W : r.w, vh = wide ? H : r.h + bl; // the area it's drawn in, for the outlines' thickness
    if (wide) { cam.setViewOffset(r.w, r.h, -r.x, -r.y, W, H); port(0, 0, W, H); if (!bust) cut(0, 0, W, H); }
    roomFor(r, people.length <= 3 || r.e > 0.5);
    if (wide) offAxis(r, -r.x, -r.y, W - r.x, H - r.y); else offAxis(r, 0, 0, r.w, r.h + bl);
    let onlySolid = null; /* the solid muscles by themselves, see stillMats */
    if (!alone && f > 0.002 && solid > 0.002) { LU.uFade.value = f * (p.dust || mo ? solid : p.appear ?? 1); U.uXr.value = f; LU.uFreq.value = U.uFreq.value * 0.78; dPivot.rotation.y = facing; dPivot.rotation.x = leanX(p); dPivot.scale.copy(pivot.scale);
      const px = Math.max(0.8, Math.min(brain.thin ? 0.9 + 0.6 * r.e : 1.5, r.h * 0.0021)); HPX.value.set(2 * px / vw, 2 * px / vh); /* outlines one pixel-width whatever area it's drawn in (zoomed or tilted they doubled) */
      for (const g of ghosts) g.material.uniforms.uDepth.value.set(cam.position.z, height * 0.11);
      // The plain see-through view (no build, nothing tapped) needs neither the build's ghost lines nor the x-ray copy:
      // two passes fewer per person, so turning stays as quick as before the see-through view (Marcus, 29 Nov: lagged).
      // Only for a row of more than three: one to three people (Trends, Home, a friend, a small squad) and an opened figure
      // keep the x-ray copy, so you see into the hands and feet and the leg through the hand (Marcus, 30 Nov: they turned
      // into white gloves when this skipped them for everyone).
      const lean = people.length > 3 && r.e < 0.01 && !p.fx && sel.y < 0.01 && sel.w < 0.01 && pickTo > 0 && pickSpin;
      for (const g of ghosts) g.visible = !lean; xrayMesh.visible = !lean && !unlit;
      /* A level-up: every other muscle stands solid and is drawn the quick way too, only the one on its way goes the long way (Marcus, 2 Jan 2027: "lagged and i missed
         complete animation"). Until then the whole body went the long way for it, half as much work again for every picture, just while something moves. */
      const up = p.fx?.up && f === 1 && !dusting && stillOn, all = p.fx && !up ? null : solidSet(), set = up && all ? all.map((v, g) => (p.fx.on[g] ? 0 : v)) : all, cutUp = set && partsOf(muscle.geometry, set);
      if (set) for (const m of [depthMesh, inkM, inkGhostM]) { if (cutUp.rest.drawRange.count) m.geometry = cutUp.rest; else m.visible = false; }
      if (up && set) { onlySolid = cutUp.only; grows.geometry = cutUp.rest; grows.visible = true; } /* what is seen through the body stays one drawing, or two that lie over each other there would change places */
      else if (stillOn && set && f === 1 && !dusting && !cutUp.mixed) { onlySolid = cutUp.only; xrayMesh.material = stillXray; if (onlySolid.drawRange.count) xrayMesh.geometry = onlySolid; else xrayMesh.visible = false; }
      { const show3 = Math.max(onDark, seen * glow) * (1 - 0.45 * Math.max(sel.y, sel.w) * (selGroup === G_HAND || selGroup === G_FOOT ? 0 : 1)) * LU.uFade.value * solid, H3 = handMat.uniforms; nerveMesh.visible = show3 > 0.01;
        if (nerveMesh.visible) { const plain = p.fx?.plain; nerveMesh.geometry = lifted ? lift.nervesFor(nervesOf(p.shape, p.fem)) : nervesOf(p.shape, p.fem); H3.uA.value = 0.95 * show3; H3.uLit.value = glow; H3.uThin.value = 0.55 / (r.ppu * handZoom * pr); for (const [g, tone, k] of [[G_HAND, H3.uHand.value, 'x'], [G_FOOT, H3.uFoot.value, 'y']]) { const own = p.has[g] && !plain; tone.copy(own ? p.pal[g] : LU.uInk.value); H3.uOwn.value[k] = own ? 1 : 0.6; } } }
      renderer.render(dScene, cam); depthMesh.visible = inkM.visible = true; xrayMesh.material = xrayMat; }
    if (!(unlit && !ctx.visible)) { const allOf = muscle.geometry; if (onlySolid) { muscle.material = stillFor(muscleMat.side); if (onlySolid.drawRange.count) muscle.geometry = onlySolid; else muscle.visible = false; } renderer.render(scene, cam); muscle.geometry = allOf; muscle.material = muscleMat; muscle.visible = solid > 0.002; grows.visible = false; }
    if (mo ? seen * mo.brain > 0.001 : seen > 0.001 && solid > 0.99) { drawBrain(r, p, mo ? seen * mo.brain : seen); if (lifted) lift.over(); } else if (brain.made && mineAt(i) && (people.length < 2 || p.id === 'me')) headSoon(ctx.geometry, 0); /* ready for when it is turned on; never for two others without you: nobody's brain is turned on there, and it was seen for one picture */
    // The dust is drawn over the whole canvas with this person's camera, so it can come from anywhere and is never
    // cut off by their box (Marcus, 29 Nov: a box showed round each person as they formed).
    if (cloud) { const was = [muscle.visible, ctx.visible]; muscle.visible = false; ctx.visible = false; for (const b of breasts) b.userData.was = b.visible, b.visible = false; cloud.visible = true;
      cam.setViewOffset(r.w, r.h, -r.x, -r.y, W, H); port(0, 0, W, H); cut(0, 0, W, H); renderer.render(scene, cam); cam.clearViewOffset();
      cloud.visible = false; [muscle.visible, ctx.visible] = was; for (const b of breasts) b.visible = b.userData.was; }
  };
  // The brain is drawn after the body with its own depth, so the head's outline never hides it; only the muscles that
  // stand solid can cover it (the neck from behind).
  // How dark it is round this figure: the smoke, or a head shown on a dark card or a dark page.
  const BUST = 0.3; // Home's card shows the head and shoulders of a tall figure: the rest is never drawn (178 of 800 px, brain.css)
  const PAGE_LINE = 0.6; // a dark page: how light the lines are of what is see-through (hands, feet, outline). Without it they were the brain room's black
  const nightOf = (r) => Math.max(brain.dark, brain.home ? (brain.pageNight ? 1 : 1 - sm(Math.min(1, r.e * 2))) : 0);
  const drawOnce = async (list) => { for (const [what, eye] of list) { await new Promise((done) => setTimeout(done, 30)); if (dead || brain.on > 0) return; const seen = []; what.traverse((x) => { if (!x.visible) { seen.push(x); x.visible = true; } }); try { renderer.setScissor(0, 0, 1, 1); renderer.render(what, eye); } finally { for (const x of seen) x.visible = false; } dirty = true; kick(); } };
  // The head's dust follows the shape of the body. A new shape is worked out between two pictures, long before the dark.
  /* The first view of the brain: Projects towards you, as inside (Marcus, 26 Dec). From a part you go back to it on the side you are. */
  const FIRST = 0.55, SIDE = () => [FIRST, -FIRST].sort((a, b) => Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle))) - Math.abs(Math.atan2(Math.sin(b - angle), Math.cos(b - angle))))[0];
  let headTimer = 0; const headSoon = (body, dk) => { const geo = body.userData.from || body; if (dk > 0.01) { brain.made.setHead(geo); return; } if (brain.headOf === geo) return; brain.headOf = geo; clearTimeout(headTimer); headTimer = setTimeout(() => { if (!dead && brain.made) { brain.made.setHead(geo); drawOnce([[brain.scene, cam]]); } }, 400); };
  const drawBrain = (r, p, seen) => { brain.made.U.uSeen.value = seen; const dk = nightOf(r); const { made } = brain, U2 = made.U, N2 = made.NU, px = r.ppu * handZoom / diveZoom() * pr /* going in, the dust stays as fine and as much as it was: closer costs the phone nothing more */, wide = Math.min(1, Math.max(0, (px * 0.19 - 70 * pr) / (130 * pr)));
    const lit = sm(brain.glow); U2.uSel.value = Array.from(brain.w, (v, k) => Math.max(v, brain.hovW[k] * 0.55)); U2.uSel.value[8] = Math.max(brain.w[8], lit, brain.hovW[8] * 0.55); U2.uAny.value = Math.max(brain.any, brain.hovK * 0.3); /* the part under the mouse lifts a little, the rest steps back a little (Marcus, 23 Dec) */ U2.uHit.value = Array.from(brain.hits); U2.uDark.value = dk; made.tone(dk); headSoon(ctx.geometry, dk); U2.uDeep.value = brain.w[7]; U2.uIn.value = sm(brain.on); made.fullStep(clockNow()); U2.uNear.value = Math.min(1, Math.max(0, (px * 0.19 / pr - 34) / 40)); U2.uDpr.value = pr; U2.uTime.value = clockNow() / 1000; U2.uPx.value = px; U2.uFine.value = wide; made.crowd(Math.max(0.36, wide) * (W < 700 ? 0.85 : 1));
    if (brain.dive > 0.001 && brain.at3) { const at = diveAt(); U2.uDive.value.set(at.x - cam.position.x, at.y - cam.position.y, at.z - cam.position.z, brain.dive); U2.uHole.value = 0.062 * handZoom; } else U2.uDive.value.w = 0;
    const B2 = made.BU, show2 = Math.max(sm(brain.on), brain.thin ? 1 - sm(Math.min(1, r.e * 2)) : 0, lit), body = Math.max(brain.w[7], lit, ...brain.litW, brain.line * 4);
    B2.uBeads.value = brain.on; B2.uPickBead.value = brain.bead; B2.uPickWas.value = brain.beadWas; B2.uPickK.value = sm(brain.beadK); B2.uGrow.value = brain.grow;
    N2.uShow.value = show2 * (1 - brain.flesh * (1 - lit)); /* solid muscles cover the cord until CNS is on too: then both show */ N2.uWave.value = brain.wave; N2.uPal.value = p.pal.map((c) => (c === plainC ? INK.day : c)); N2.uLitG.value = Array.from(brain.litW); N2.uAnyLit.value = Math.max(...brain.litW);
    { const v = renderer.getViewport(rimView); made.clear.uniforms.uClearAt.value.set(v.x / W, 1 - (v.y + v.w) / H, v.z / W, v.w / H); if (made.clear.step(W, H, performance.now(), brain.on > 0.5 && !(brain.dive > 0.04) ? brain.rooms : NO_ROOMS, reduced.matches)) { dirty = true; kick(); } } /* the dust goes out where names stand */
    const cord = show2 > 0.01, night = dk > 0.01, inside = brain.on > 0.01;
    for (const [part, on] of [['glass', night], ['flow', true], ['cord', cord], ['nerves', cord && body > 0.02], ['sparks', cord && body > 0.02], ['beads', inside && made.beadIds().length > 0], ['links', inside && made.links.geometry.getAttribute('position')?.count > 0]]) made[part].visible = on;
    if (lifted) { if (!lift.cordBent()) for (const part of ['cord', 'nerves', 'sparks', 'flow']) made[part].visible = false; /* until they know the way through the bent body */ } else made.bent?.('');
    N2.uOver.value = brain.flesh; brain.solid.visible = !brain.unlit && brain.flesh < 0.004 /* the nerves show through the whole anatomy */ && (night || cord || inside); /* only the cord, the nerves and the glass can be covered: by day on the page none is drawn, and this was a sixth of the whole picture for nothing */ brain.solid.geometry = muscle.geometry; brain.pivot.rotation.copy(pivot.rotation); brain.pivot.scale.copy(pivot.scale); renderer.clearDepth(); renderer.render(brain.scene, cam);
    if (brain.on > 0.5) { const { part, power } = brain.rimOf(brain.w), { z: wide2, w: high2 } = renderer.getViewport(rimView); made.rim.draw(renderer, cam, { part, power: power * sm(brain.on) * (1 - Math.min(1, brain.dive * 3)), tone: made.U.uCol.value[part], wide: wide2, high: high2, px: pr, view: [cam.projectionMatrix, cam.matrixWorld, brain.fig.matrixWorld], at: brain.fig.matrixWorld }); } /* the line round the part you are at */
    if (brain.said && brain.on > 0.5) brain.said.put(brain.dive > 0.04 ? null : placeOn(beadV.copy(made.centre[brain.said.part]), r));
    if (brain.named && brain.on > 0.5) brain.named.put(brain.dive > 0.04 ? null : brain.named.ids.map((id) => beadOn(made.beadIds().indexOf(id), r))); };
  const rimView = new THREE.Vector4(), NO_ROOMS = new Map();
  // Where a note's dot is on the screen, and how much it faces you.
  const beadV = new THREE.Vector3(), beadN = new THREE.Vector3();
  const placeOn = (v, r) => { brain.fig.localToWorld(v).project(cam); return { x: (v.x + 1) / 2 * r.w + r.x, y: (1 - v.y) / 2 * (r.h + bleedAt(r)) + r.y }; };
  const beadOn = (k, r) => { if (k < 0) return null; const { geometry } = brain.made.beads; beadV.fromBufferAttribute(geometry.getAttribute('position'), k); return { ...placeOn(beadV, r), front: beadN.fromBufferAttribute(geometry.getAttribute('normal'), k).transformDirection(brain.fig.matrixWorld).z }; };
  const beadTo = (k, now = false) => { if (k === brain.bead) return; brain.beadWas = now ? -1 : brain.beadK > 0.5 ? brain.bead : brain.beadWas; brain.bead = k; brain.beadK = now ? 1 : 0; };
  // On the way from one note to another that it is tied to (brainTravel). Whatever comes between ends it: the head still turns to
  // the note you asked for, unless you turned it yourself on the way.
  const goEnd = () => { const { go } = brain; if (!go) return; brain.go = null; brain.beadK = 1; if (go.turn && go.u < 1) face = go.to; };
  const goOn = (ms) => { const { go } = brain; go.u = Math.min(1, go.u + ms / go.ms); const e = sm(Math.max(0, go.u)); go.way.at(e, go.spot);
    if ((drag && !drag.held) || steered || aimA !== null) go.turn = false; /* your own turn wins */
    if (go.turn) { angle = go.from + go.by * e; speed = 0; face = null; }
    brain.made.BU.uGo.value = e; brain.beadK = sm(Math.min(1, Math.max(0, (go.u - 0.66) / 0.26)));
    if (!go.there && go.u > 0.86) { go.there = true; brain.hits[go.part] = 0.7; }
    if (go.u >= 1) goEnd(); };
  const NONE = new THREE.Color(0, 0, 0);
  let zoomedFlag = false;
  const render = () => {
    if (W < 1 || H < 1 || gl.isContextLost()) return; /* the graphics are gone and the page doesn't know yet: three.js throws on a shader it has just made; the next frame comes with them */
    // Zoomed in far enough that heads reach the names: the page fades the names back (html.b3dZoomed), so a name never
    // sits on a face (Marcus, 29 Nov).
    if (!shotStand && (handZoom > 1.12) !== zoomedFlag) { zoomedFlag = handZoom > 1.12; document.documentElement.classList.toggle('b3dZoomed', zoomedFlag); }
    renderer.info.reset();
    port(0, 0, W, H); cut(0, 0, W, H);
    let top = -1; for (let i = 0; i < people.length; i++) if (ts[i] > 0 && (top < 0 || ts[i] >= ts[top])) top = i;
    const covered = top >= 0 && ts[top] >= 1;
    if (top >= 0) { veilMat.opacity = Math.min(1, ease(ts[top]) * 1.6); veilMat.color.copy(PAPER).lerp(INK.room, brain.dark); }
    /* fully open the ground is only its colour: the canvas is emptied to it, instead of emptied and then painted over point by point */
    if (duo && people.length === 2) { if (covered) renderer.setClearColor(veilMat.color, 1); renderer.clear(); renderer.setClearColor(0x000000, 0); show(0); renderer.setViewport(0, 0, W, H); renderer.setScissorTest(false); ghostMat.opacity = 0.48 * sm(Math.min(1, duo.k * 2)); renderer.render(ghostScene, veilCam); renderer.clearDepth(); show(1); }
    else if (covered) { renderer.setClearColor(veilMat.color, 1); renderer.clear(); renderer.setClearColor(0x000000, 0); show(top); }
    else {
      renderer.clear(); for (let i = 0; i < people.length; i++) if (i !== top) show(i);
      if (top >= 0) { port(0, 0, W, H); cut(0, 0, W, H); renderer.render(veilScene, veilCam); renderer.clearDepth(); show(top); }
    }
    placeWho();
    // Aura's entrances: where each person stands right now (in the host, CSS px) and how far in they are, so the names
    // under the squad follow the bodies as they fly in and slide aside.
    if (onRow && !inOver && (rows > 1 || rowsSent > 1 || people.some((p) => p.appear !== undefined))) { rowsSent = rows; onRow(people.map((p, i) => { const r = place(i); return r ? { x: r.x, w: r.w, top: Math.round(r.y + r.h - hostH), o: p.dust ? (p.appear < 1 || !p.formedAt ? 0 : Math.min(1, Math.max(0, (performance.now() - p.formedAt - 250) / 600))) : p.appear ?? 1 } : null; })); } // a name comes just after its person has formed; in two rows the top row's names sit in the gap under it
    dirty = false;
  };

  // The loop only runs while there is something to draw: on screen, page visible, and something moving.
  let paused = false;
  const live = () => !dead && !paused && !covered?.() && !document.hidden && (onScreen || inOver);
  // A picked muscle, by a click or the mouse on its row, never stops the figure on a page or in full screen (28 Dec, after Marcus: "By default, stuff
  // should be spinning"). In the mind it holds still to look at it, until you spin it yourself: then it keeps turning your way.
  let spunSincePick = false;
  // Turned by hand and let go without a throw (Marcus, 30 Nov and 25 Dec): everyone rests where you left them until you flick
  // them, in its direction. A redraw, Strength / Recovery, a pick or a tap never starts them again; only another page does.
  // tools/letgo-check.cjs holds this. A throw is the finger's own speed over its last 60 ms (FLICK, px a ms), not its last
  // step: one step of 1 or 2 px while lifting counted as a throw, so a careful let go often span on.
  let rest = false, restOn = null; const FLICK = 0.2;
  const fling = (d) => { const at = Math.min(d.path.findIndex(([t]) => d.lt - t <= 60), d.path.length - 2), from = d.path[Math.max(0, at)]; return Math.abs(d.last - from[1]) / Math.max(16, d.lt - from[0]); }; /* steps from before the 60 ms never count: on a phone that dropped a frame they made a flick look slow */
  const idleSpeed = () => (reduced.matches || calm.on || hold || rest || eye.to > 0 || (brain.onTo && (selGroup || brain.glowTo) && !spunSincePick) || (brain.sel !== null && brain.on > 0.01 && !spunSincePick) ? 0 : 0.006 * Math.sign(speed || 1));
  const settle = () => { // back in the row after closing
    inOver = false; fit(); asked = DPR; W = H = 0; over.classList.remove('on', 'in'); document.removeEventListener('keydown', onKey);
    if (hostEl) hostEl.appendChild(canvas);
    size(); render();
  };
  const onePoint = new Uint8Array(4);
  const tick = (now) => {
    raf = 0; if (!live()) { seen = null; return; }
    const ms = Math.min(50, now - (lastT || now)), dt = ms / 16.7; lastT = now;
    let moving = dirty;
    // steerGlide: towards the hands' aim, a share of the way each frame so it arrives in about one camera frame.
    const gliding = aimA !== null || aimZ !== null;
    if (gliding) { const k = 1 - Math.exp(-ms / Math.max(6, Math.min(90, steerGap * 0.55)));
      /* The turn follows the hand like a spring with no bounce (critically damped), not a glide that stops on arrival
         (Marcus, 2 Dec: "turns 15 degrees and stops, 15 and stops"): the old glide reached each camera point early and
         stood still until the next, so a quick turn pulsed whenever the camera ran slower than the glide (dim room, busy
         Mac). The spring keeps its speed between camera frames, so the figure turns on every screen frame at the
         hand's own speed, and still comes to rest exactly where the hand stops. Exact solution: stable at any frame gap. */
      /* 3 Dec ("not as snappy as it used to be"): between camera frames the aim carries on at the hand's last speed (at
         most one camera frame ahead), so the spring can be stiff, about a third of a camera frame behind, and still
         never stand still between frames. */
      if (aimA !== null) { if (drag) { aimA = null; vA = 0; } else { face = null; const gapMs = Math.max(16, Math.min(160, steerGap)), w = 5 / gapMs;
        const since = performance.now() - aimAt, lead = Math.max(16, steerGap) * 1.25;
        if (vAim && since > Math.max(16, steerGap) * 1.6) vAim = 0; /* the hand stopped sending: settle exactly where it last was */
        const target = aimA + vAim * Math.min(lead, since), x0 = angle - target, e = Math.exp(-w * ms), c = vA + w * x0;
        angle = target + (x0 + c * ms) * e; vA = (vA - w * c * ms) * e;
        if (Math.abs(vAim) < 1e-7 && Math.abs(aimA - angle) < 1e-4 && Math.abs(vA) < 1e-6) { angle = aimA; aimA = null; vA = 0; } } }
      if (aimZ !== null) { handZoom += (aimZ - handZoom) * k; if (Math.abs(aimZ - handZoom) < 1e-4) { handZoom = aimZ; aimZ = null; } }
      moving = true; }
    /* 3D view: the eye follows the head a quarter of a camera frame behind (smooth at 120 Hz with a 30 Hz camera), and
       the whole effect eases in and out over about 400 ms. */
    { const k = 1 - Math.exp(-ms / 45), ka = 1 - Math.exp(-ms / 140), was = eye.x + eye.y + eye.z + eye.amt;
      eye.x += (eye.tx - eye.x) * k; eye.y += (eye.ty - eye.y) * k; eye.z += (eye.tz - eye.z) * k; eye.amt += (eye.to - eye.amt) * ka;
      if (Math.abs(eye.to - eye.amt) < 0.002) eye.amt = eye.to;
      if (Math.abs(eye.x + eye.y + eye.z + eye.amt - was) > 1e-5) moving = true; }
    { const want = pickMid(); if (Math.abs(want - poi) > 1e-3) { poi += (want - poi) * Math.min(1, 0.12 * dt); if (handZoom > 1.001) moving = true; } else poi = want; }
    if (!drag || drag.held) { const idle = idleSpeed(); if (Math.abs(speed - idle) > 1e-5 || idle) { speed += (idle - speed) * Math.min(1, 0.04 * dt); angle += speed * dt; moving = true; } else speed = idle; }
    else moving = true;
    if (roll) { rollOn(ms); moving = true; }
    let anim = false;
    const fast = Boolean(drag && !drag.held && drag.far >= 1) || gliding || Math.abs(speed) > 0.03 || ts.some((t, i) => t !== (open === i ? 1 : 0)) || (anims.length > 0 && inOver);
    watch(now, `${brain.onTo ? 'brain' : ''}${fast ? (drag ? 'turn' : 'open') : inOver ? 'rest' : now - pageMoved < 220 ? 'scroll' : 'page'}`);
    if (inOver && brain.onTo && now - brain.at < 2500) { const gap = now - (pace.last ?? now); if (pace.last !== null && gap < 400) { pace.n++; if (gap > 4 && gap < 21) pace.quick = true; /* a phone saving power runs at half speed all the time: that is not lag */ if (gap > pace.worst) pace.worst = gap; if (gap > 25) pace.slow++; } pace.last = now; } else pace.last = null;
    if (brain.made) { /* everything about the brain eases on the same clock as the body */
      const ease2 = (a, b, tau) => (Math.abs(b - a) < 0.0008 ? b : a + (b - a) * (1 - Math.exp(-ms / (reduced.matches ? 1 : tau)))), was = brain.on + brain.dark + brain.any + brain.cz + brain.cy + brain.cfx + brain.cfy + brain.wave;
      if (brain.on !== brain.onTo) { brain.on = Math.max(0, Math.min(1, brain.on + Math.sign(brain.onTo - brain.on) * ms / (reduced.matches ? 1 : brain.onTo ? 1100 : open < 0 ? 380 : 800))); }
      const e = sm(brain.on); if (brain.dark !== brain.darkTo) brain.dark = Math.max(0, Math.min(1, brain.dark + Math.sign(brain.darkTo - brain.dark) * ms / (reduced.matches ? 1 : brain.darkTo ? 1250 : open < 0 ? 420 : 850)));
      if (brain.show !== null && (now > brain.showTo || brain.onTo)) { brain.show = null; anim = true; } const lit = brain.go && brain.go.u < 0.62 ? brain.go.home : brain.sel ?? brain.show ?? brain.tour, soft = brain.tour !== null && lit === brain.tour && brain.sel === null ? 0.7 : 1; /* going through every note: its part burns brighter, the others keep all their light */ /* on the way to another note the part you come from stays lit until you are nearly there; show: a part that glows for a moment on the page */
      for (let s = 0; s < 9; s++) { const at = brain.hov >= 0 && (s === brain.hov || (s === 8 && brain.hov === 6)) && brain.on > 0.5 ? 1 : 0; if (brain.hovW[s] !== at) { brain.hovW[s] = ease2(brain.hovW[s], at, 140); if (Math.abs(brain.hovW[s] - at) < 0.004) brain.hovW[s] = at; anim = true; } }
      { const to = brain.hov >= 0 && brain.on > 0.5 ? 1 : 0; if (brain.hovK !== to) { brain.hovK = ease2(brain.hovK, to, 140); if (Math.abs(brain.hovK - to) < 0.004) brain.hovK = to; anim = true; } }
      for (let s = 0; s < 9; s++) { const to = lit !== null && (s === lit || (s === 8 && brain.sel === 6)) ? soft : 0; /* 8 is the cord with its nerves, out over the muscles: only when you pick Movement, never for a part that glows or sparkles by itself (Marcus, 22 Dec) */ if (brain.w[s] !== to) anim = true; brain.w[s] = ease2(brain.w[s], to, brain.tour === null ? 150 : 320); if (brain.hits[s] > 0) { brain.hits[s] = Math.max(0, brain.hits[s] - ms / 1100); anim = true; } }
      if (brain.paris) { const { part, from, ms: long } = brain.paris, u = (now - from) / long, lights = brain.made.U.uParis.value; const how = u >= 1 ? 0 : sm(Math.min(1, Math.max(0, u) * 9)) * (1 - sm(Math.max(0, (u - 0.72) / 0.28))); if (part < 0) lights.fill(how); else lights[part] = how; /* -1: all of it, at the end of the Wrap */ if (u >= 1) { brain.paris = null; anim = true; } } /* it sparkles, then it is calm again */
      if (brain.glow !== brain.glowTo) { brain.glow = Math.max(0, Math.min(1, brain.glow + Math.sign(brain.glowTo - brain.glow) * ms / (reduced.matches ? 1 : 420))); anim = true; }
      brain.any = ease2(brain.any, lit !== null && soft === 1 ? 1 : 0, 170);
      { const to = brain.tour !== null && !brain.go && brain.rest !== null && aimZ === null && !reduced.matches && !calm.on && now - brain.tourAt > 220 ? 1 - Math.min(1, Math.abs(Math.atan2(Math.sin(brain.rest - angle), Math.cos(brain.rest - angle))) / 0.9) : 0; if (brain.near !== to) { brain.near = ease2(brain.near, to, 240); anim = true; } } /* a little closer to the note it stands at, a little back on the way to the next */
      { if (!brain.onTo && !brain.on && brain.glow < 0.01) brain.flesh = brain.glowTo ? brain.fleshTo : 0; /* on a page it is there from the first picture, nothing dips */ const to = brain.onTo ? (brain.whole ? brain.fleshTo : 0) : brain.glow > 0 || brain.glowTo ? brain.fleshTo : 0; if (brain.flesh !== to) anim = true; brain.flesh = Math.abs(to - brain.flesh) < 0.02 ? to : ease2(brain.flesh, to, 160); }
      if (brain.bare !== brain.bareTo) { brain.bare = Math.max(0, Math.min(1, brain.bare + Math.sign(brain.bareTo - brain.bare) * ms / (reduced.matches ? 1 : 420))); anim = true; }
      for (let g = 1; g < 16; g++) { const to = brain.lit.includes(GROUPS[g - 1]) ? 1 : 0; if (brain.litW[g] !== to) anim = true; brain.litW[g] = ease2(brain.litW[g], to, 220); }
      if (brain.onTo && brain.on > 0) { if (aimZ !== null) { brain.cz = handZoom; brain.reach = aimZ / brain.zoom; } /* zoomed by hand: it stays as close as your hands left it */ else if (!drag || drag.held) handZoom = brain.cz = ease2(brain.cz || handZoom, 1 + (brain.zoom * brain.reach * (1 + 0.18 * brain.near) - 1) * sm(Math.min(1, brain.on * 1.5)), 300); brain.cy = ease2(brain.cy, brain.y, 210); brain.cfx = ease2(brain.cfx, brain.fx, 330); brain.cfy = ease2(brain.cfy, brain.fy + 0.09 * brain.tallTo * brain.near, 330); /* closer, the top of the head stays where it was */ }
      else if (brain.on > 0) { handZoom = 1 + (brain.cz - 1) * e; }
      else if (brain.cz) { brain.cz = 0; handZoom = 1; }
      if (brain.go) { goOn(ms); anim = true; }
      if (brain.onTo) brain.made.landed(brain.live === null ? brain.bead : -1, Boolean(brain.go) || reduced.matches || calm.on);
      if (brain.made.tripLight(ms, Boolean(brain.go))) anim = true; /* the line lights up as you go along it, and ebbs away when you are there */
      if (!brain.go && brain.beadK < 1) { brain.beadK = Math.min(1, brain.beadK + ms / (reduced.matches ? 1 : 200)); anim = true; }
      /* in along the line and out again at the other note; a tap or your own hand on the way lets go softly from wherever it is */
      { const { go } = brain, mine = drag && !drag.held || steered || aimZ !== null, to = go && !mine && go.u > 0 ? sm(Math.sin(go.u * Math.PI)) : 0; if (to > 0 || brain.dive > 0) { anim = true;
        if (go) { if (!brain.at3 || brain.dive < 0.01) (brain.at3 ||= new THREE.Vector3()).copy(go.spot); else brain.at3.lerp(go.spot, 1 - Math.exp(-ms / 60)); }
        brain.dive += (to - brain.dive) * (1 - Math.exp(-ms / (go ? 70 : 150))); if (!to && brain.dive < 0.002) brain.dive = 0;
        if (brain.onTo && brain.on > 0 && aimZ === null) handZoom = brain.cz * diveZoom(); } }
      if (brain.grow < 1) { brain.grow = Math.min(1, brain.grow + ms / 650); anim = true; }
      brain.line = ease2(brain.line, brain.view === 'body' ? (brain.whole ? 0.3 : 0.62) : brain.view === 'cord' ? 0.20 : 0, 300);
      if (brain.wave >= 0) { brain.wave -= ms / 900; if (brain.wave < 0) { brain.wave = -1; if (brain.landing) { brain.hits[brain.landing[0]] = 1; const f = brain.landing[1]; brain.landing = null; if (f) f(); } } }
      if (brain.on !== brain.onTo || brain.dark !== brain.darkTo || Math.abs(brain.on + brain.dark + brain.any + brain.cz + brain.cy + brain.cfx + brain.cfy + brain.wave - was) > 1e-5) anim = true;
      if ((brain.on > 0 || brain.glow > 0 || (brain.thin && onScreen)) && !reduced.matches && !calm.on) moving = true; /* it never stands still: signals run between the parts and down the cord, thirty pictures a second */ }
    for (let i = 0; i < people.length; i++) { const to = open === i ? 1 : 0, t = ts[i] || 0; if (t !== to) { ts[i] = Math.max(0, Math.min(1, t + Math.sign(to - t) * ms / (reduced.matches ? 1 : 480))); anim = true; } }
    if (Math.abs(pickTo - pickOn) > 0.002) { pickOn += (pickTo - pickOn) * Math.min(1, 0.2 * dt); anim = true; } else pickOn = pickTo;
    /* In the mind the brain and the whole body turn all the way round by themselves, the same slow turn as every figure (idleSpeed; Marcus, 27 Dec:
       "side to side, I don't like it. Just make it spin"; until v906 they went to and fro). brain.rest: where it goes first, by the short way; null: it
       is there. Put down by hand it stays there (rest); at a note it was asked to show (brain.shown) it stands still. */
    if (brain.onTo && brain.sel === null && !brain.lit.length && brain.on > 0) {
      if ((drag && !drag.held) || selGroup || steered || Math.abs(speed) > 0.008) { if ((!drag || drag.held) && !selGroup) spunSincePick = true; brain.rest = null; brain.shown = false; brain.turnV = 0; } /* the hands, the tilt and a throw turn it as they turn the body */
      else if (brain.rest === null) { if (!rest) { hold = false; face = null; spunSincePick = true; } }
      else { const d = Math.atan2(Math.sin(brain.rest - angle), Math.cos(brain.rest - angle)); speed = 0;
        if (brain.tour !== null && !reduced.matches && !calm.on) { /* from note to note it sets off and lands softly, and never faster than a third of a turn a second, however fast you scroll */ const t = Math.min(ms, 50) / 1000; brain.turnV += (Math.max(-TOUR_MOST, Math.min(TOUR_MOST, d * 2.4)) - brain.turnV) * (1 - Math.exp(-t / 0.12)); angle += brain.turnV * t; if (Math.abs(d) > 0.03) anim = true; else moving = true; }
        else if (Math.abs(d) > 0.03) { angle += d * (1 - Math.exp(-ms / 260)); anim = true; }
        else { if (!brain.shown && !brain.go) brain.rest = null; else angle += d; moving = true; } } }
    if (face !== null && (!drag || drag.held)) { const d = Math.atan2(Math.sin(face - angle), Math.cos(face - angle)); if (Math.abs(d) > 0.002) { angle += d * Math.min(1, 0.15 * dt); speed = 0; anim = true; } }
    if (people.some((p) => p.appear !== undefined && p.appear > 0 && p.appear < 1)) layout();
    if (anims.length) { anim = true; for (const a of anims.slice()) { if (a.t0 === null) a.t0 = now; if (a.steady) { a.el += a.last === null ? 0 : Math.min(34, now - a.last); a.last = now; } const u = Math.min(1, (a.clock ? a.clock(now) - a.from : a.steady ? a.el : now - a.t0) / a.ms); a.step(u); if (u >= 1) { anims.splice(anims.indexOf(a), 1); if (a.done) a.done(); } } }
    const sy = selGroup === sel.x ? 1 : 0;
    if (Math.abs(sy - sel.y) > 0.002 || sel.w > 0.002) { sel.y += (sy - sel.y) * Math.min(1, 0.2 * dt); sel.w += (0 - sel.w) * Math.min(1, 0.2 * dt); anim = true; } else { sel.y = sy; sel.w = 0; }
    if (inOver && open < 0 && !anim && ts.every((t) => !t)) { settle(); moving = false; }
    else if (moving || anim) {
      // The slow turn by itself is drawn 60 times a second (Marcus, 25 Dec: at 30 it looked like lag), 30 on a phone that can't keep that up, with many people, on Home's card and for a brain that stands still; anything the finger does gets every frame.
      const calm = (!drag || drag.held) && !anim && !dirty && !gliding && Math.abs(speed) < 0.008; /* gliding to the hands' aim gets every frame */
      /* Scrolling the page never stops a figure, on any page (Marcus, 23 and 26 Dec): v757 to v817 held it still meanwhile. */
      if (!calm || now - lastDraw >= (filming ? 40 : brain.thin || (brain.onTo && (!speed || brainSlow)) || people.length > 3 || idleSlow ? 30 : 12)) { if (RICH) { const due = asked * finerBy(); if (pr > due || (calm && pr < due)) W = H = 0; } size(); const since = calm && trying() ? performance.now() : 0; if (!since) times.length = 0; render(); if (since) { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, onePoint); tried(performance.now() - since); } lastDraw = now; if (filming) filming(canvas, angle, now, calm && !inOver ? speed : 0); if (drag?.at) { const wait = performance.now() - drag.at, one = paces.touch ||= { n: 0, worst: 0, sum: 0 }; drag.at = 0; if (wait < 2000) { one.n++; one.sum += wait; one.worst = Math.max(one.worst, wait); } } }
    }
    // One loop only. An animation that ends inside this frame and starts the next (each step of a build, each person's
    // turn) calls kick(), which already asked for the next frame; asking again here started a second loop, and they
    // multiplied: about 400 draws a second in Aura's drop, eight frames a second on screen (found 28 Nov).
    if (moving || anim || idleSpeed()) { if (!raf) raf = requestAnimationFrame(tick); } else { lastT = 0; seen = null; }
  };
  /* The phone measures itself (22 Dec): gaps between frames while it opens, turns, rests, and how long from the finger's
     first movement to the first picture that shows it. Only times, for brainPace and the app's own 'pace' event. */
  const paces = {}; let seen = null, quickPhone = false, idleSlow = false, brainSlow = false, filming = null; /* filming: gets every picture drawn on the page, with where the figure stood */
  const watch = (now, what) => { const gap = seen && seen.what === what ? now - seen.now : 0; seen = { now, what }; if (gap <= 0 || gap > 1000) return;
    const one = paces[what] ||= { n: 0, slow: 0, worst: 0, sum: 0, run: 0 }; one.n++; one.sum += gap; if (gap > 4 && gap < 21) quickPhone = true; /* a phone saving power runs at half speed all the time: that is not lag */ if (gap > one.worst) one.worst = gap; if (gap > 25) { one.slow++; one.run++; } else one.run = Math.max(0, one.run - 0.2);
    if (pr > asked && quickPhone && one.run >= 3) { tired = true; dirty = true; } /* never lag for looks */
    if ((what === 'page' || what === 'rest') && quickPhone && one.run >= 12) idleSlow = true;
    if (inOver && quickPhone && brain.onTo && what === 'brainrest' && one.run >= 8) brainSlow = true; /* fewer pictures of the slow turn, never less sharp */ };
  const kick = () => { if (!raf && live()) raf = requestAnimationFrame(tick); };
  /* what is picked stands as it will stand once every fade is over */
  const allNow = () => { sel.y = selGroup ? 1 : 0; sel.w = 0; brain.glow = brain.glowTo; brain.bare = brain.bareTo; brain.flesh = brain.onTo ? (brain.whole ? brain.fleshTo : 0) : brain.glowTo ? brain.fleshTo : 0; };

  // Tapping.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const personAt = (x, y) => { // x, y in canvas pixels
    if (open >= 0) return open;
    for (let i = 0; i < people.length; i++) { const r = place(i); if (r && x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i; }
    return -1;
  };
  // On the brain: 'b' and the number of the part under the finger (the muscles in front of it win, as you see it).
  const pickBrain = (r, x, y) => { brain.pivot.rotation.copy(pivot.rotation); brain.pivot.scale.copy(pivot.scale); brain.pivot.updateMatrixWorld(true);
    const at = (px, py) => { ndc.set((px - r.x) / r.w * 2 - 1, -((py - r.y) / (r.h + bleedAt(r)) * 2 - 1)); ray.setFromCamera(ndc, cam);
      const hits = ray.intersectObject(brain.made.mesh, false), sec = brain.made.mesh.geometry.userData.sec, deep = brain.on > 0.5 && brain.any < 0.5 && px === x && py === y && hits.find((h) => sec[h.face.a] === 7), hit = deep || hits.find((h) => brain.any < 0.5 || sec[h.face.a] !== 7) || hits[0]; if (!hit) return null; /* Memories glows through what is before it: a finger right on it means it */
      const m = people[0] && brain.on < 0.5 ? ray.intersectObject(touch(), false).find((h) => people[0].pick[muscle.geometry.userData.grp[h.face.a]]) : null; if (m && m.distance < hit.distance) return null; const s = sec[hit.face.a]; return 'b' + (s === 8 ? 6 : s); };
    const beadAt = (reach) => { if (!(brain.on > 0.5 && brain.made.beads.visible)) return null; const at = brain.made.beads.geometry.getAttribute('position'), nn = brain.made.beads.geometry.getAttribute('normal'), v = new THREE.Vector3(), q = new THREE.Vector3(); let best = null, near = reach; brain.pivot.rotation.copy(pivot.rotation); brain.pivot.scale.copy(pivot.scale); brain.pivot.updateMatrixWorld(true);
      for (let k = 0; k < at.count; k++) { v.fromBufferAttribute(at, k); brain.fig.localToWorld(v).project(cam); const back = q.fromBufferAttribute(nn, k).transformDirection(brain.fig.matrixWorld).z < -0.1, far = Math.hypot((v.x + 1) / 2 * r.w + r.x - x, (1 - v.y) / 2 * (r.h + bleedAt(r)) + r.y - y) + (back ? 8 : 0); if (far < near) { near = far; best = k; } }
      return best !== null ? 'n' + best : null; };
    const dot = beadAt(24); if (dot) return dot; /* a dot is picked before the part it sits on: it is small and the part is big (Marcus, 23 Dec) */
    const own = at(x, y); if (own) return own; for (let k = 0; k < 8; k++) { const h = at(x + 9 * Math.cos(k * Math.PI / 4), y + 9 * Math.sin(k * Math.PI / 4)); if (h) return h; }
    if (brain.on > 0.5) for (let k = 0; k < 12; k++) { const h = at(x + 20 * Math.cos(k * Math.PI / 6), y + 20 * Math.sin(k * Math.PI / 6)); if (h) return h; } /* a finger just beside a part meant that part */
    if (brain.on > 0.5) { const v = new THREE.Vector3(); let near = 26; for (const [y0, z0] of [[0.66, -0.026], [0.6, -0.043], [0.54, -0.066], [0.48, -0.073], [0.42, -0.07], [0.36, -0.06], [0.3, -0.043], [0.24, -0.028]]) { v.set(0, y0, z0); brain.fig.localToWorld(v).project(cam); near = Math.min(near, Math.hypot((v.x + 1) / 2 * r.w + r.x - x, (1 - v.y) / 2 * (r.h + bleedAt(r)) + r.y - y)); } if (near < 12) return 'b6'; } /* on the cord itself: a tap beside it is beside */
    return null; };
  const pick = (i, x, y, exact = false) => { // null: beside the body; 0: on the body, not a muscle; else the group number
    const r = place(i); if (!r) return null;
    aim(r); const bl = bleedAt(r); if (bl) cam.setViewOffset(r.w, r.h, 0, 0, r.w, r.h + bl); else if (cam.view) cam.clearViewOffset();
    offAxis(r, 0, 0, r.w, r.h + bl);
    pivot.rotation.y = angle; pivot.rotation.x = leanX(people[i]); { const wx = (people[i]?.wx || 1) * handZoom; pivot.scale.set(wx, handZoom, wx); } /* as large as it is drawn: without it, every tap in the brain landed beside it */ if (!people[i] || !useGeo(people[i])) return null; scene.updateMatrixWorld(true);
    const whole = brain.onTo && brain.view === 'body' && brain.whole; /* the whole body in the dark: muscles first, as anywhere */
    if (!whole && !lifted && brain.made && (r.ppu * handZoom * 0.19 > 26)) { const b = pickBrain(r, x, y); if (b !== null) return b; }
    const cast = (px, py) => { ndc.set((px - r.x) / r.w * 2 - 1, -((py - r.y) / (r.h + bl) * 2 - 1)); ray.setFromCamera(ndc, cam);
      const hit = ray.intersectObjects([touch(), ctx], false)[0];
      return hit ? (hit.object !== ctx ? muscle.geometry.userData.grp[hit.face.a] : 0) : null; };
    const g = cast(x, y); if (g || exact) return g; /* exact: a mouse at rest. One look; the ring below takes several frames while the figure turns */
    if (g === 0 && brain.made && ctx.geometry.getAttribute('aHead')) { const hit = ray.intersectObjects([touch(), ctx], false)[0]; if (hit?.object === ctx && ctx.geometry.getAttribute('aHead').getX(hit.face.a) > 0.5) return 'bh'; } // the head: the way into the brain
    // A fingertip is wider than a muscle's edge. A tap that just misses (beside the outline at the shoulder, on the
    // skin between two muscles) goes to the muscle most of the ring around it lands on: first 7 px out, then 14.
    // The shoulders are a thin strip from most sides, so their hits count double.
    for (const rad of [7, 14]) { const votes = new Map(); let best = 0;
      for (let k = 0; k < 8; k++) { const h = cast(x + rad * Math.cos(k * Math.PI / 4), y + rad * Math.sin(k * Math.PI / 4)); if (!h) continue;
        const v = (votes.get(h) || 0) + (h === G_SHOULDER ? 2 : 1); votes.set(h, v); if (!best || v > votes.get(best)) best = h; }
      if (best) return best; }
    return g;
  };
  // The line under the open figure: the picked muscle with what the app says about it ("Traps · Elite 5.4",
  // "Quads · 2 days ago") when it passes a label, else just its name.
  // With info (the app's explanation for that muscle, or nothing), an (i) sits after the name and opens it in a box.
  const showName = () => { const key = GROUPS[selGroup - 1];
    if (!key && brain.glowTo) { const sw = document.createElement('i'), text = document.createElement('span'); sw.style.background = theme('--clay', CLAY); text.textContent = 'CNS'; nameEl.replaceChildren(sw, text); nameEl.classList.add('on'); setInfo(false); return; }
    if (key) { const p = people[open >= 0 ? open : 0], c = p?.pal[selGroup], hex = c && c !== plainC ? '#' + c.getHexString() : CLAY;
      const sw = document.createElement('i'), text = document.createElement('span'); if (String(hex).toLowerCase() === theme('--levelElite', '').toLowerCase()) sw.className = 'muscleSwatch tierElite'; else sw.style.background = hex; text.textContent = p?.labels[key] || LABEL[key];
      const about = info && open >= 0 ? info(key, open) : '';
      nameEl.replaceChildren(sw, text, ...(about ? [infoBtn] : [])); nameEl.classList.add('on');
      if (about) infoEl.innerHTML = about; else setInfo(false); }
    else { nameEl.classList.remove('on'); setInfo(false); } };
  const infoBtn = document.createElement('button'); infoBtn.type = 'button'; infoBtn.className = 'infoBtn body3dInfoBtn'; infoBtn.textContent = 'i';
  infoBtn.setAttribute('aria-label', 'Why this level'); infoBtn.setAttribute('aria-expanded', 'false');
  const infoEl = document.createElement('div'); infoEl.className = 'body3dInfo'; infoEl.setAttribute('role', 'note'); let infoOpen = false;
  const setInfo = (on) => { if (on === infoOpen) return; infoOpen = on; infoBtn.setAttribute('aria-expanded', String(on));
    if (on && !infoEl.parentNode) document.body.appendChild(infoEl); infoEl.classList.toggle('on', on); };
  infoBtn.addEventListener('click', () => setInfo(!infoOpen));
  // Open, a tap anywhere outside the box closes it and does nothing else (it doesn't unpick the muscle or turn the body);
  // the cross and the list beside the figure still work as well.
  window.addEventListener('pointerdown', (e) => { if (dead || !infoOpen || infoEl.contains(e.target) || infoBtn.contains(e.target)) return; setInfo(false);
    if (e.target === canvas) e.stopPropagation(); }, true);
  const doExpand = (i) => {
    if (dead || i === open || !people[i]) return false;
    open = i; setWho(people[i]); showName();
    if (!inOver) {
      /* Full screen it turns by itself, whatever stopped it on the page: a muscle picked there, a tap beside, put down by hand (Marcus, 28 Dec: "I open the view
         in full screen, and I have to start spinning it"). What you do once it is open stops it as ever. Not on the way into the mind, which has its own turn. */
      if (!brain.soon && !brain.onTo && !steered && face === null && !(pickTo > 0 && !pickSpin)) { rest = hold = false; spunSincePick = true; }
      const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); if (/^#[0-9a-f]{6}$/i.test(bg)) PAPER.set(bg);
      inOver = true; fit(); asked = brain.soon ? brainPr() : DPR_OPEN; brain.soon = false; W = H = 0; if (!over.parentNode) document.body.appendChild(over);
      over.insertBefore(canvas, over.firstChild); over.classList.add('on'); document.addEventListener('keydown', onKey);
      size(); render(); requestAnimationFrame(() => { if (open >= 0) over.classList.add('in'); });
    } else over.classList.add('in'); /* opened again while the last one still flew back: its cross stayed away for good (Marcus, 27 Dec: "You can't exit it") */
    dirty = true; kick(); return true;
  };
  const doCollapse = () => { if (open < 0) return false; open = -1; setInfo(false); over.classList.remove('in'); dirty = true; kick(); return true; };
  // The name over an opened figure: a friend's opens their page ("Romi ›"); your own shows no name.
  // Opened: the name sits just above the head. The crown is projected with the opened figure's own camera, so it holds
  // for every screen and every height.
  const crown = new THREE.Vector3(); let whoTop = -1;
  const placeWho = () => { if (!inOver || open < 0) return; const r = place(open); if (!r) return; aim(r); const bl = bleedAt(r);
    crown.set(0, height / 2 + 0.01, 0).project(cam); const y = Math.round(r.y + (1 - crown.y) / 2 * (r.h + bl) - 26);
    if (y !== whoTop) { whoTop = y; whoEl.style.top = `${Math.max(8, y)}px`; } };
  const setWho = (p) => { whoEl.textContent = p?.link && onWho ? p.name || '' : ''; whoEl.classList.toggle('link', Boolean(p?.link && onWho)); };
  whoEl.addEventListener('click', () => { const p = people[open]; if (p?.link && onWho) { doCollapse(); onWho(p.link); } });
  const userCollapse = () => { if (stay?.()) return; if (brain.onTo && onBrain) { onBrain('close'); return; } if (doCollapse() && onCollapse) onCollapse(); };
  const onKey = (e) => { if (e.key === 'Escape' && infoOpen) setInfo(false); else if (e.key === 'Escape' && brain.onTo && onBrain) { if (brain.whole && selGroup && onPick) onPick(null, open); else onBrain('close'); } else if (e.key === 'Escape' && open >= 0) userCollapse(); };
  function mineAt(i) { const me = people.findIndex((p) => p.id === 'me'); return i === (me >= 0 ? me : 0); } /* your own figure: in Train together it can stand anywhere in the row */
  const openUp = (i) => { if (onOpen) onOpen(i); else if (doExpand(i) && onExpand) onExpand(i); };
  const tap = (e) => {
    const b = canvas.getBoundingClientRect(), k = canvas.offsetHeight / b.height || 1, x = (e.clientX - b.left) * k, y = (e.clientY - b.top) * k; /* smaller over the open calendar (35-timeline.js) */
    if (open >= 0) {
      if ((ts[open] || 0) < 0.5) return;
      const g = pick(open, x, y);
      if (typeof g === 'string' && !mineAt(open)) return; /* only your own figure has the brain */
      if (typeof g === 'string' && !brain.onTo) { if (onPick) onPick('brain', open); return; } /* one tap on the brain and you are in your notes (Marcus, 22 Dec) */
      if (g === 'bh') { if (brain.whole && onBrain) onBrain('in'); else if (brain.onTo && onBrain) onBrain(null); return; }
      if (typeof g === 'string') { if (onBrain) onBrain(g[0] === 'n' ? { note: brain.made.beadIds()[Number(g.slice(1))] } : Number(g.slice(1))); return; }
      if (brain.onTo && !brain.whole) { if (g && onPick && (brain.sel === 6 || brain.lit.length)) { onPick(GROUPS[g - 1], open); return; } if (onBrain) onBrain(null); return; } /* beside the brain: the whole body, still in the dark */
      if (brain.onTo) { if (g && onPick) onPick(GROUPS[g - 1], open); else if (g === null && (selGroup || brain.glowTo) && onPick) onPick(null, open); return; } /* the whole body in the dark: only the cross leaves it */
      if (g) { if (onPick) onPick(GROUPS[g - 1], open); } else if (g === null) { if (onMiss) onMiss(); if (selGroup || brain.glowTo) { if (onPick) onPick(null, open); } else userCollapse(); }
      return;
    }
    const i = personAt(x, y); if (i < 0) { if (onMiss) onMiss(); return; } /* a tap beside every muscle: the app puts the view back */
    const twice = lastTap && lastTap.i === i && e.timeStamp - lastTap.t < 320 && Math.hypot(x - lastTap.x, y - lastTap.y) < 30;
    lastTap = twice ? null : { i, t: e.timeStamp, x, y };
    const g = twice ? 0 : pick(i, x, y), lit = brain.glowTo; /* the nervous system was on: a tap beside only turns it off, and it turns as before */
    if (typeof g === 'string') { if ((!mineAt(i) || !onBrain || onBrain('open') === false)) openUp(i); return; } /* the head opens your notes; where the brain is not yours to open, the figure */
    if (g) { if (onPick) onPick(GROUPS[g - 1], i); } else if (g === 0) openUp(i);
    else if (g === null && onMiss) onMiss();
    if (g === null && !lit && !(pickTo > 0 && !pickSpin)) { hold = rest = true; speed = 0; kick(); } // beside the body: stop turning; a drag turns it again
  };
  // Drag sideways to spin (with a little throw); a touch that moved less than 6 px is a tap. Up and down is left
  // to the page (touch-action: pan-y), which then cancels the pointer.
  // While a body is turned the page knows (html.b3dDrag): it holds its redraws and still decorations until you let go.
  const dragging = (on) => { document.documentElement.classList.toggle('b3dDrag', on); if (!on) document.dispatchEvent(new Event('b3ddragend')); };
  const down = (e) => { if (e.button || (e.target !== canvas && e.target !== hostEl)) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: angle, last: e.clientX, lt: e.timeStamp, far: 0, side: 0, was: speed, spun: spunSincePick, held: Boolean(brain.onTo), path: [[e.timeStamp, e.clientX]] }; if (brain.go) { brain.go.turn = false; goEnd(); } /* a finger on the way ends the trip there */ dragging(true); if (!drag.held) { speed = 0; hold = pickTo > 0 && !pickSpin; } try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} kick(); };
  /* In the dark a finger that only taps changes nothing at all: no turn, no stop (Marcus, 22 Dec: every tap beside the body
     nudged it, and its thin lines shimmered). It turns from 6 px on, what a tap may be, from where the finger is by then, so nothing jumps. */
  const HELD = 6;
  // A mouse over the brain: the part under it lifts a little, so its dots are easier to hit. Computer only; a finger has no hover.
  let hoverAt = 0, hoverLate = 0, hoverTook = 0;
  const hoverSet = (part, dot = -1) => { if (brain.hov === part && brain.hovDot === dot) return; brain.hovDot = dot; if (brain.hov !== part) { brain.hov = part; dirty = true; kick(); } if (onBrain) onBrain({ over: part, note: dot < 0 ? null : brain.made.beadIds()[dot] }); };
  const hoverOver = (e) => {
    clearTimeout(hoverLate); if (dead) return;
    if (e.pointerType !== 'mouse' || drag || open < 0 || !brain.onTo || brain.whole || !brain.made) { if (brain.hov !== -1) hoverSet(-1); return; }
    const now = performance.now(), gap = hoverTook < 5 ? 24 : 80; if (now - hoverAt < gap) { hoverLate = setTimeout(() => hoverOver(e), gap); return; } hoverAt = now; /* the last look is always where the mouse is now */
    const b = canvas.getBoundingClientRect(), k = canvas.offsetHeight / b.height || 1, g = pick(open, (e.clientX - b.left) * k, (e.clientY - b.top) * k); hoverTook = performance.now() - now;
    if (typeof g !== 'string' || g[0] === 'b') hoverSet(typeof g === 'string' ? Number(g.slice(1)) : -1); else { const dot = Number(g.slice(1)); hoverSet(Math.round(brain.made.beads.geometry.getAttribute('aS').getX(dot)), dot); }
  };
  canvas.addEventListener('pointermove', hoverOver); canvas.addEventListener('pointerleave', () => { clearTimeout(hoverLate); if (brain.hov !== -1) hoverSet(-1); });
  // A mouse on a muscle: the page shows what a tap there shows (43-shows.js), in every picture while it moves. Where looking it up takes too long
  // for that (restTook, ms) it waits until the mouse lies still.
  let restTimer = 0, restFrame = 0, restTook = 0;
  const restMove = (e) => {
    if (!onRest || e.pointerType !== 'mouse' || (e.currentTarget === canvas) !== (open >= 0)) return;
    clearTimeout(restTimer); cancelAnimationFrame(restFrame); if (e.buttons || drag || steered) return;
    const { clientX, clientY, target } = e;
    const look = () => {
      if (dead || drag || (brain.onTo && !brain.whole)) return; /* in the brain: hoverOver */
      const from = performance.now();
      const b = canvas.getBoundingClientRect(), k = canvas.offsetHeight / b.height || 1, x = (clientX - b.left) * k, y = (clientY - b.top) * k, i = open >= 0 ? open : personAt(x, y), g = (target === canvas || target === hostEl) && i >= 0 ? pick(i, x, y, true) : null;
      restTook = performance.now() - from;
      onRest(typeof g === 'number' && g > 0 ? GROUPS[g - 1] : null, canvas, [clientX, clientY]);
    };
    if (restTook < 5) restFrame = requestAnimationFrame(look); else restTimer = setTimeout(look, 60);
  };
  const restGone = (e) => { clearTimeout(restTimer); cancelAnimationFrame(restFrame); if (onRest && e.pointerType === 'mouse' && !e.buttons) onRest(null, canvas); };
  /* A finger that goes up or down beside the figure is scrolling, not turning (Marcus, 26 Dec): the figure takes no touch as a scroll (v458), so it
     turns on by itself as it did, or stands still if it stood, until the finger really goes sideways. */
  const scrolls = (e) => !inOver && !drag.held && e.pointerType !== 'mouse' && Math.abs(e.clientY - drag.y) >= 6 && Math.abs(e.clientY - drag.y) > 1.2 * drag.side; /* a thumb scrolls in a slant; side: the furthest it went sideways, so a turn that came back is still a turn */
  const goOnAsBefore = (d) => { speed = d.was; spunSincePick = d.spun; };
  const move = (e) => { if (!drag || drag.id !== e.pointerId) return;
    drag.side = Math.max(drag.side, Math.abs(e.clientX - drag.x));
    if (drag.page) { const gone = Math.abs(e.clientX - drag.x); if (gone < 12 || gone < Math.abs(e.clientY - drag.y)) return; Object.assign(drag, { page: false, turned: true, held: false, x: e.clientX, last: e.clientX, lt: e.timeStamp, a: angle }); speed = 0; }
    else if (!drag.turned && scrolls(e)) { goOnAsBefore(drag); Object.assign(drag, { page: true, held: true, x: e.clientX, y: e.clientY, far: Math.max(drag.far, 6) }); kick(); return; }
    drag.far = Math.max(drag.far, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    if (drag.held) { if (drag.far < HELD) return; Object.assign(drag, { held: false, x: e.clientX, last: e.clientX, lt: e.timeStamp, a: angle }); speed = 0; hold = false; }
    face = null; if (drag.far >= 6) spunSincePick = true; /* from the first pixel: it waited for 6 and then jumped (22 Dec) */ const k = 0.012; /* the same turn per pixel everywhere: on a wide window the mouse turned it less than half as far and felt behind (Marcus, 29 Nov) */
    angle = drag.a + (e.clientX - drag.x) * k; speed = Math.max(-0.3, Math.min(0.3, (e.clientX - drag.last) * k / Math.max(1, e.timeStamp - drag.lt) * 16.7)); drag.last = e.clientX; drag.lt = e.timeStamp; drag.at ??= e.timeStamp; drag.path.push([e.timeStamp, e.clientX]); if (drag.path.length > 40) drag.path.shift(); kick(); };
  const up = (e) => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; dragging(false);
    if (d.far < 6) { if (!d.held) speed = 0.0001 * Math.sign(d.a - angle || 1); tap(e); } else if (d.page) { /* it scrolled: nothing was put down */ } else if (e.timeStamp - d.lt > 80 || reduced.matches || Math.abs(speed) < 0.004 || fling(d) < FLICK) { speed = 0; rest = true; } else rest = false; kick(); };
  /* The finger scrolled the page after all: it was never meant for the figure, which turns on as it did (Marcus, 26 Dec). One that stood still stays so. */
  const cancel = () => { if (drag) { dragging(false); if (!drag.held) goOnAsBefore(drag); } drag = null; kick(); };
  const listen = (el, on) => { for (const [n, f] of [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', cancel], ['wheel', wheelTurn], ['pointermove', restMove], ['pointerleave', restGone]]) el[on ? 'addEventListener' : 'removeEventListener'](n, f, n === 'wheel' ? { passive: false } : undefined); };
  // On a trackpad two fingers sideways turn the figure, no click, wherever it stands: on every page, full screen and in the mind (Marcus, 27 Dec: "I'm
  // preaching consistency", "like people are used to"; the way they look around inside, 29-inside.js). The side you see goes with your fingers, with
  // the Mac's own glide after them, and it stands still where it lands. Up and down stays the page's: a scroll in a slant neither turns the figure nor
  // stops one that turns. In the mind nothing scrolls under it, so there every step sideways counts.
  const WHEEL_TURN = 0.006, wheel = { at: -999, way: '', side: 0, up: 0, sum: 0 };
  const sidewaysBy = (e) => { /* how far this step turns it; null: it is the page's */
    const unit = e.deltaMode ? 30 : 1, x = e.deltaX * unit, y = e.deltaY * unit, w = wheel;
    if (e.timeStamp - w.at > 180) Object.assign(w, { way: '', side: 0, up: 0, sum: 0 }); w.at = e.timeStamp;
    w.side = w.side * 0.8 + Math.abs(x); w.up = w.up * 0.8 + Math.abs(y);
    if (!w.way) { w.sum += x; if (Math.max(w.side, w.up) < 4) return w.side > w.up ? 0 : null; w.way = w.side > w.up ? 'turn' : 'page'; return w.way === 'turn' ? w.sum : null; }
    if (w.way === 'turn' ? w.up > 12 && w.up > 2 * w.side : w.side > 24 && w.side > 2 * w.up) w.way = w.way === 'turn' ? 'page' : 'turn'; /* the fingers clearly went the other way without a pause */
    return w.way === 'turn' ? x : null;
  };
  const wheelTurn = (e) => {
    if (e.ctrlKey || e.metaKey || (e.target !== canvas && e.target !== hostEl) || (e.currentTarget === canvas) !== (open >= 0)) return; /* in its slot the slot listens, opened the canvas */
    const by = open >= 0 && brain.onTo ? e.deltaX * (e.deltaMode ? 30 : 1) : sidewaysBy(e); if (by === null) return;
    if (e.cancelable) e.preventDefault(); /* sideways is also Chrome's way back a page */
    if (!by || drag || steered || aimA !== null) return;
    if (brain.go) { brain.go.turn = false; goEnd(); }
    face = null; hold = false; rest = spunSincePick = true; brain.rest = null; brain.turnV = speed = 0; angle -= by * WHEEL_TURN; dirty = true; kick();
  };
  listen(canvas, true); // the opened figure; in its slot the slot itself listens (see attach)
  // A lost GPU context usually comes back; if it hasn't after 3 s (iOS after the app was in the background), the app
  // is told so it can build a new view instead of leaving an empty frame.
  let lostTimer = 0;
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); clearTimeout(lostTimer); lostTimer = setTimeout(() => { if (!dead && onLost) onLost(); }, 3000); });
  canvas.addEventListener('webglcontextrestored', () => { clearTimeout(lostTimer); dirty = true; kick(); });
  closeEl.addEventListener('click', userCollapse);

  const io = 'IntersectionObserver' in window ? new IntersectionObserver((en) => { onScreen = en[en.length - 1].isIntersecting; if (onScreen) { dirty = true; kick(); } }) : null;
  if (io) io.observe(canvas); else onScreen = true;
  // Resizing (dragging the window's edge on the computer). Every step used to allocate a new full-sharpness canvas
  // and draw it at once, twice (the observer and the window both fire). Now a resize in progress is drawn once a
  // frame, as sharp as ever.
  const resized = () => { if (dead) return; measured = false;
    const w = inOver ? over.clientWidth : hostEl ? hostEl.clientWidth : 0, h = inOver ? over.clientHeight : hostEl ? hostEl.clientHeight : 0;
    if (!W || !H || (inOver ? w === W && h === H : w === hostW && h === hostH)) { size(); if (dirty) render(); kick(); return; } // first size, or nothing changed
    if (inOver && w === W && Math.abs(h - H) > 90) { size(); render(); kick(); return; } // another room at once (the timeline came, went or grew), not an edge being dragged: drawn before it is painted, or one frame stood stretched
    dirty = true; if (live()) kick(); else { size(); render(); } };
  stillSoon();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(resized) : null;
  const onVis = () => { if (!document.hidden) { dirty = true; kick(); } };
  const onWin = resized;
  document.addEventListener('visibilitychange', onVis); window.addEventListener('resize', onWin);

  const handle = {
    // The brain. addBrain(): loads it once and puts it in the head. brainSet({ on, sel, lit, bead, view, fx, fy, size }): in
    // or out of the brain, the picked part, the muscles a note is about, where on the screen it sits (0 to 1) and how
    // much of the screen it takes. brainNotes([{ id, section }]): a bead each. brainFile(section, done): a note travels up the
    // cord and lands in its part.
    async addBrain() { if (brain.made || dead) return Boolean(brain.made); const { makeBrain, rimOf } = await import('/brain3d.js'); brain.rimOf = rimOf;
      const pa = muscleGeo.getAttribute('position'), ga = muscleGeo.getAttribute('aGroup'), by = Array.from({ length: 16 }, () => []); for (let i = 0; i < (muscleGeo.userData.n0 || pa.count); i += 7) by[Math.round(ga.getX(i))].push([pa.getX(i), pa.getY(i), pa.getZ(i)]);
      const made = await makeBrain(THREE, { groups: GROUPS, theme, groupVerts: (g) => by[g] }); if (dead) { made.dispose(); return false; }
      brain.scene = new THREE.Scene(); brain.pivot = new THREE.Group(); brain.fig = new THREE.Group(); brain.fig.position.copy(center).negate(); brain.pivot.add(brain.fig); brain.scene.add(brain.pivot); brain.fig.add(...made.parts);
      brain.solid = new THREE.Mesh(muscle.geometry, new THREE.ShaderMaterial({ colorWrite: false, side: THREE.DoubleSide, uniforms: { uPick: U.uPick, uSel: U.uSel }, vertexShader: 'uniform float uPick[16]; uniform vec4 uSel; attribute float aGroup; varying float vS; void main(){ vS = uSel.y > 0.5 ? 1.0 - step(0.5, abs(aGroup - uSel.x)) : uPick[int(aGroup + 0.5)]; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float vS; void main(){ if (vS < 0.6) discard; gl_FragColor = vec4(0.0); }' })); brain.solid.renderOrder = -1; brain.solid.frustumCulled = false; brain.fig.add(brain.solid);
      try { await breathe(); made.setHead(brain.headOf = ctx.geometry.userData.from || ctx.geometry); await breathe(); await Promise.all([renderer.compileAsync(brain.scene, cam), renderer.compileAsync(dScene, cam), made.rim.ready(renderer, cam)]);
        /* and drawn once, one point large, so the phone has everything on its graphics chip */
await drawOnce([[brain.scene, cam], [dScene, cam], [veilScene, veilCam]]);
      } catch {} /* made ready before anyone taps; without it the first way in is only slower */
      if (dead) { made.dispose(); return false; } brain.made = made; dirty = true; kick(); return true; },
    // card: the figure on the page stands on a dark card, so it is drawn as light. page: the whole page is dark.
    // thin: a big head in a small window keeps the thin lines of the small figure.
    brainMade: () => (brain.made && !dead ? { THREE, made: brain.made } : null), // for the view from inside (js/29-inside.js)
    brainSoon() { brain.soon = true; }, // the next opening goes straight into the brain
    brainPace: () => ({ slowest: Math.round(pace.worst), slow: pace.slow, frames: pace.n, sharp: brainPr() }),
    // What the phone measured since it was last asked: { turn: { n, slow, worst, sum }, open, rest, page, touch }.
    paces: () => { const out = { ...paces, sharp: { move: DPR_OPEN, spin: DPR_OPEN, brain: brainPr() } }; for (const what in paces) delete paces[what]; return out; },
    pause(on) { paused = Boolean(on); if (!on) { dirty = true; kick(); } }, // something covers the page (the Earth): nothing is drawn under it
    brainNight(card, page, thin) { brain.thin = Boolean(thin); brain.home = card || page ? 1 : 0; brain.card = Boolean(card); brain.pageNight = Boolean(page); dirty = true; kick(); },
    brainNotes(list, pairs = [], live = null, again = true) { if (!brain.made) return; const { go } = brain; if (!go || live !== null) goEnd(); if (live !== null && again) brain.grow = 0; else if (live === null) brain.grow = 1; brain.live = live; brain.made.setNotes(list, pairs, live); if (brain.go) { /* a note saved while you are on your way: you go on */ const way = brain.made.wayOf(...brain.go.ids); if (way) { brain.go.way = way; brain.beadWas = way.a; brain.bead = way.b; brain.made.tripOn(way, true); } else goEnd(); } dirty = true; kick(); },
    brainFull(list) { brain.made?.setFull(list); }, // which parts have notes: the others are dim
    brainWake() { brain.made?.wake(); },
    // The mouse rests on a note on the page (30-hover.js): its part glows and turns to you; null: it goes on as it was. A figure you stopped stays where you left it.
    brainPeek(part) {
      if (dead || !brain.made || brain.onTo) { brain.peekWas = null; return; }
      if (part === null) { const was = brain.peekWas; brain.peekWas = null; if (!was) return; brain.show = null; if (!was.hold) { face = was.face; hold = false; if (!drag && Math.abs(speed) < 0.0001) speed = reduced.matches ? 0 : 0.0001; } dirty = true; kick(); return; }
      brain.peekWas ||= { face, hold }; brain.show = part; brain.showTo = Infinity;
      if (!brain.peekWas.hold && !drag && !steered && !reduced.matches) { face = partFace(part); hold = true; speed = 0; }
      dirty = true; kick();
    },
    brainLand(part, ms = 1300) { if (!brain.made || brain.onTo) return; brain.show = part; brain.showTo = performance.now() + ms; dirty = true; kick(); }, // a part glows for a moment, on the page
    brainParis(part, ms = 5200) { if (!brain.made || dead) return; brain.made.U.uParis.value.fill(0); brain.paris = { part, from: clockNow(), ms }; dirty = true; kick(); }, // a part sparkles like the Eiffel Tower on the hour
    brainNames(ids, put) { brain.named = put && ids.length ? { ids, put } : null; dirty = true; kick(); }, // put gets where these notes' dots are, with every picture
    brainRoom(name, area) { const was = brain.rooms.get(name); if (area) brain.rooms.set(name, area); else if (!brain.rooms.delete(name)) return; if (!was || !area) { dirty = true; kick(); } }, // words stand here (left, top, right, bottom): the dust makes room
    brainPart(part, put) { brain.said = part === null ? null : { part, put }; if (part === null) put(null); dirty = true; kick(); }, // where the middle of this part is, with every picture: its name stands there (30-hover.js)
    film(each) { filming = each; kick(); }, // each picture as it is drawn, or null: no more
    // One picture on a clock of its own, for a video (js/47-share.js): everything that moves goes on to `now`, and `then` gets the picture before it is gone. Paused in between.
    // at: how far round it stands, when the video says so. stand: { zoom, down }: how large, and how far under the middle; drawn at that size, never enlarged after (the dust went grey).
    shoot(now, then, at, stand) { if (dead || gl.isContextLost()) throw new Error('body3d: no picture'); cancelAnimationFrame(raf); raf = 0; paused = false; onScreen = dirty = true; shotAt = now; if (stand) { shotStand = stand; handZoom = stand.zoom; panY = 0; } if (at !== undefined) { angle = at; speed = 0; hold = true; face = null; } filming = then; try { tick(now); } finally { filming = null; paused = true; cancelAnimationFrame(raf); raf = 0; } },
    brainStay(on) { brain.stay = Boolean(on); dirty = true; kick(); }, // the brain is seen in the head whatever is picked (the video)
    ready: (list) => Promise.all((list || []).map((p) => want(strong ? shapeOf(p, avgOf(p, GROUPS)) : null, p.sex === 'female'))), // these people's bodies are built
    pose(at, then, going = 0) { if (dead || inOver) return; angle = at; speed = going; tiltX = 0; dirty = true; size(); render(); then?.(canvas); }, // stands like this from now, and hands over the picture just drawn
    brainShut() { if (open >= 0) { doCollapse(); ts.fill(0); settle(); } }, // back in its place on the page at once, under the dark
    brainSet({ on, sel: s, lit, bead, view: look3 = 'brain', fx = 0.5, fy = 0.5, wide = 0.6, tall = 0.5, whole = false, turn = true, flesh, now = false } = {}) { if (!brain.made || dead) return; goEnd(); if (flesh !== undefined) brain.fleshTo = flesh ? 1 : 0;
      const ppu1 = Math.min(H / (height * 1.18), W / (height * WIDE * 1.18)), first = on && !brain.onTo, out = on === false && brain.onTo;
      if (on !== undefined) { brain.onTo = on ? 1 : 0; brain.darkTo = on ? 1 : 0; if (first) { brain.glow = brain.glowTo = brain.flesh = 0; pace.n = pace.slow = pace.worst = 0; pace.last = null; if (inOver) setPr(brainPr()); brain.rest = FIRST; brain.restWas = rest; rest = false; /* another page: it turns, and the page's own figure stands again when you are back */ hold = true; speed = 0; face = null; spunSincePick = false; if (selGroup) handle.setSelected(null); if (brain.on === 0) { brain.cz = handZoom; brain.cy = center.y; brain.cfx = 0.5; brain.cfy = 0.5; } } if (!on) { brain.sel = null; brain.lit = []; brain.dive = 0; beadTo(-1, true); hold = false; face = null; rest ||= brain.restWas; brain.restWas = false; if (!rest) speed = reduced.matches ? 0 : 0.0001; } }
      if (selGroup && !whole) handle.setSelected(null); { const was = brain.whole; brain.whole = Boolean(on && whole); if (brain.whole && !was) brain.fresh = true; } if (bead !== undefined) beadTo(bead, first); if (lit !== undefined) brain.lit = lit;
      if (s !== null || bead === -1 || first) { brain.tour = null; brain.turnV = 0; brain.shown = false; } brain.tallTo = tall;
      if (s !== undefined && s !== brain.sel) { brain.sel = s; spunSincePick = false; if (s === null) { hold = true; face = null; speed = 0; brain.rest = SIDE(); } else { face = partFace(s); hold = true; speed = 0; } }
      /* the whole body: it stands as with the cord picked, and as it is when a muscle brought you here */
      if (brain.fresh) { brain.fresh = false; const near = [2.6, -2.6].sort((a, b) => Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle))) - Math.abs(Math.atan2(Math.sin(b - angle), Math.cos(b - angle))))[0]; face = null; speed = 0; hold = true; brain.rest = turn ? near : angle; }
      if (first || out || look3 !== brain.view) brain.reach = 1;
      brain.fx = fx; brain.fy = fy; const [y, w, h] = look3 === 'body' ? [center.y, height * WIDE, height * 1.02] : look3 === 'cord' ? [0.46, 0.5, 0.98] : [0.8, 0.2, 0.2];
      brain.y = y; brain.zoom = Math.max(look3 === 'body' ? 0.4 : 1, Math.min(9, Math.min(W * wide / w, H * tall / h) / ppu1)); if (first) { brain.at = performance.now(); brain.on = brain.dark = 1; brain.cz = handZoom = brain.zoom; brain.cy = brain.y; brain.cfx = fx; brain.cfy = fy; brain.line = 0; brain.view = look3; angle = face ?? brain.rest; tiltX = 0; panY = 0; anims.length = 0; if (open >= 0) ts[open] = 1; }
      if (out) { brain.on = brain.dark = brain.cz = brain.flesh = 0; handZoom = 1; brain.w.fill(0); brain.any = 0; brain.live = null; brain.grow = 1; setPr(inOver ? DPR_OPEN : DPR); }
      if (now && brain.sel !== null) { for (let one = 0; one < 9; one++) brain.w[one] = one === brain.sel || (one === 8 && brain.sel === 6) ? 1 : 0; brain.any = 1; } /* the mouse is on this part: it burns at once, the head turns to it meanwhile */
      brain.view = look3; dirty = true; kick(); },
    brainLook(part) { if (dead) return; brain.tour = null; brain.turnV = 0; brain.shown = false; brain.rest = partFace(part); kick(); }, // turns the brain so this part faces you
    // A note picked by going through the list: its dot lights up and the head turns until the dot is on the side you see, by
    // the short way. A turn of your own still wins: the next note takes over from there.
    // tour: you go through all your notes, whatever part they are in: its part lights up, and the head comes a little closer there.
    brainAt(id, tour = false) { if (!brain.made || dead || !brain.onTo) return; const k = brain.made.beadIds().indexOf(id); beadTo(k); dirty = true;
      if (tour && k >= 0) { brain.tour = brain.made.beads.geometry.getAttribute('aS').getX(k); brain.tourAt = performance.now(); }
      if (k >= 0 && !steered && eye.to === 0) { const at = brain.made.beads.geometry.getAttribute('position'), x = at.getX(k), z = at.getZ(k) + 0.014;
        if (Math.hypot(x, z) > 0.012) { const front = Math.atan2(-x, z), off = Math.atan2(Math.sin(angle - front), Math.cos(angle - front)), to = front + Math.max(-0.3, Math.min(0.3, off));
          spunSincePick = false; speed = 0; hold = true; if (brain.sel === null) { face = null; brain.rest = to; brain.shown = true; } else face = to; } }
      kick(); },
    // From one note to another it is tied to, along the line between them (Marcus, 25 Dec): a light runs ahead, the head turns
    // with it and comes a little closer, and the other note's dot lights up as you get there. home: the part you come from.
    // Asked right after brainSet has picked the other note. The camera goes in through the head with the light and out at the other note.
    // wait: ms you first stand at the note you come from (the dark is still opening).
    brainTravel(one, two, home, wait = 0) { const way = brain.made && !dead && brain.onTo && !reduced.matches && !calm.on ? brain.made.wayOf(one, two) : null; if (!way) return false;
      const at = way.at(1, new THREE.Vector3()), z = at.z + 0.014, near = (a) => Math.atan2(Math.sin(a - angle), Math.cos(a - angle)); let by = 0;
      if (wait) { const from = way.at(0, new THREE.Vector3()); angle = brain.rest = Math.atan2(-from.x, from.z + 0.014) + 0.3; }
      if (brain.lit.length && face !== null) by = near(face); else if (Math.hypot(at.x, z) > 0.012) { const front = near(Math.atan2(-at.x, z)); by = front - Math.max(-0.3, Math.min(0.3, front)); }
      brain.beadWas = way.a; brain.bead = way.b; brain.beadK = 0; face = null; speed = 0; hold = true; spunSincePick = false;
      const ms = 1450 + 110 * Math.abs(by); brain.go = { way, ids: [one, two], spot: way.at(0, new THREE.Vector3()), u: -wait / ms, ms, from: angle, by, to: angle + by, turn: !steered && eye.to === 0, home, part: brain.sel ?? home };
      brain.made.tripOn(way); dirty = true; kick(); return true; },
    brainBead: (id) => (brain.made ? brain.made.beadIds().indexOf(id) : -1),
    brainFace(key) { if (dead) return; face = BACK.has(key) ? Math.PI : 0; hold = true; speed = 0; spunSincePick = false; kick(); },
    brainFile(s) { if (!brain.made) return; brain.hits[s] = 0.7; brain.wave = 1; brain.landing = [s]; dirty = true; kick(); },
    brainSkin: () => [muscle.geometry, ctx.geometry], // what the nerves must stay inside of (tools/flesh-check.cjs)
    brainState: () => ({ shown: GROUPS[selGroup - 1] || null, shownK: sel.y, glow: brain.glow, lit: brain.sel === null ? 0 : brain.w[brain.sel], flesh: brain.flesh, bare: brain.bare, picked: Boolean(brain.glowTo), grow: brain.grow, on: brain.on, onTo: brain.onTo, dark: brain.dark, sel: brain.sel, tour: brain.tour, turnV: brain.turnV, angle, zoom: handZoom, dive: brain.dive, going: Boolean(brain.go), ready: Boolean(brain.made) }),
    /* where the line your figure turns around is drawn, across the screen: what stands under it stands right under it (tools/line-check.cjs) */
    lineAt() { const r = place(Math.max(0, open)); if (!r || !inOver) return null; if (cam.view) cam.clearViewOffset(); aim(r); const x = brain.on > 0 && brain.fig ? placeOn(new THREE.Vector3(0, brain.y, -0.014), r).x : (new THREE.Vector3(0, cam.position.y, 0).project(cam).x + 1) / 2 * r.w + r.x, at = canvas.getBoundingClientRect(); dirty = true; return at.left + x * at.width / W; },
    attach(host, page) { // page: the route it stands on; the same one again keeps a figure at rest
      if (dead || !host) return;
      measured = false;
      if (host !== hostEl) { if (page !== restOn) { if (rest && !(pickTo > 0 && !pickSpin)) hold = false; /* a tap beside held it too, and it never turned again on any page (28 Dec) */ rest = false; } restOn = page; if (hostEl) { hostEl.classList.remove('body3dHost'); listen(hostEl, false); } listen(host, true); if (ro) { ro.disconnect(); ro.observe(host); ro.observe(over); /* the opened body too: when its room changed (the timeline, the whole body) the old picture was stretched into it (Marcus, 28 Dec: "squished") */ } hostEl = host; host.classList.add('body3dHost'); hostW = hostH = 0; }
      if (!inOver && canvas.parentNode !== host) host.appendChild(canvas); fit();
      // Draw before the browser paints, so a moved or resized canvas never shows empty.
      size(); render(); kick();
    },
    // The dev colours, live: plain muscle and skin colours and finishes (level colours and their finishes come with
    // each person's muscles: color and fin). Heads re-read the level colours from the page.
    setLook({ plain, skin, plainFin: pf = 0, skinFin = 0 } = {}) {
      if (plain) plainC.set(plain); if (skin) HU.uSkinC.value.set(skin);
      plainFin = pf; HU.uPlainFin.value = pf; HU.uSkinFin.value = skinFin; readHeads();
      for (const p of people) { p.fin = p.finOwn.map((f) => (f < 0 ? plainFin : f)); p.fin[0] = 0; if (HEADS[p.head]) p.pal[0] = new THREE.Color(HEADS[p.head][0]); }
      dirty = true; kick();
    },
    setPeople(list, { fade = 0 } = {}) {
      if (duo && list[0]?.id !== 'then' && list.length > 1) { duo = null; hold = false; face = null; speed = reduced.matches ? 0 : 0.0001; } /* another page's people while January was still going back into the body: theirs is the room, and the way back below ends without touching them */
      const prev = people;
      people = (list || []).map((p) => {
        const pal = [plainC], fin = [0], finOwn = [-1], bulk = [0], has = [0], labels = {}, fem = p.sex === 'female';
        const avg = strong ? avgOf(p, GROUPS) : 0;
        /* PRANK, delete after 12 Dec 2026: the stone recovery colour is drawn as stone (finish 3) */
        const stoneHex = getComputedStyle(document.documentElement).getPropertyValue('--recoveryStone').trim().toLowerCase();
        for (const g of GROUPS) { const m = (p.muscles || {})[g] || {}; const mf = m.color && stoneHex && String(m.color).toLowerCase() === stoneHex ? 3 : m.fin | 0; pal.push(m.color ? new THREE.Color(m.color) : plainC); fin.push(m.color ? mf : plainFin); finOwn.push(m.color ? mf : -1); has.push(m.color ? 1 : 0); if (m.label) labels[g] = String(m.label); bulk.push(strong ? bulkStrong(g, m.level, fem, avg) : bulkOf(g, m.level, fem)); }
        // Build: wider for more weight at the same height (BMI), within a calm range.
        const cm = p.heightCm > 0 ? p.heightCm : DEFAULT_CM, bmi = p.kg > 0 ? p.kg / (cm / 100) ** 2 : 23;
        // pickHas: every muscle that has a colour stands solid, the rest stays see-through (Aura: never plain white).
        const pick = [0, ...GROUPS.map((g) => ((p.pickHas ? Boolean((p.muscles || {})[g]?.color) : (p.picks || []).includes(g)) ? 1 : 0))];
        if (HEADS[p.head]) { loadMarks(); pal[0] = new THREE.Color(HEADS[p.head][0]); } // the small muscles with no group (neck, hands, feet) go with it
        return { met: new Array(16).fill(1), id: p.id, name: p.name || '', link: p.link || '', head: HEADS[p.head] ? p.head : null, headMark: p.headMark !== false, headLook: p.headMark === 'crest' ? 1 : 0, cm, pal, fin, finOwn, bulk, has, fem, labels, pick, zoom: p.zoom || 1, wx: Math.max(0.9, Math.min(strong ? frameCap(avg) : 1.12, Math.sqrt(bmi / 23))), shape: strong ? shapeOf(p, avg) : null };
      });
      // A body not built yet is asked for in the background and drawn the moment it arrives.
      for (const p of people) want(p.shape, p.fem).then(() => { if (!dead) { dirty = true; kick(); warmSoon(); } });
      warmSoon();
      // Someone still fading in (Aura, before the drop) keeps fading in across a redraw.
      // An entrance still running follows the person to their new copy (old.next): Aura recolours everyone while the
      // first one forms, and the animation kept moving the old copy, so the one on screen froze half formed (Marcus, 30 Nov).
      for (const p of people) { const old = prev.find((o) => o.id === p.id); if (old) old.next = p; }
      for (const p of people) { const old = prev.find((o) => o.id === p.id); if (old && old.appear !== undefined) Object.assign(p, { appear: old.appear, dust: old.dust, dustStream: old.dustStream, dustSrc: old.dustSrc, formedAt: old.formedAt }); }
      // fade: someone who was already there glides from the old colours and sizes to the new; a build in progress carries on.
      if (fade) for (const p of people) { const old = prev.find((o) => o.id === p.id); if (!old) continue;
        const to = { pal: p.pal, bulk: p.bulk }, from = { pal: old.pal.map((c) => c.clone()), bulk: old.bulk.slice() };
        p.pal = from.pal.map((c) => c.clone()); p.bulk = from.bulk.slice(); if (old.fx) p.fx = old.fx;
        /* the metal glides with the colour: it comes a little before it and goes a little after it, so Elite's colour is never seen flat */
        const fins = p.fin, metal = (f) => f > 0 && f < 3, shineOf = (g) => (metal(old.fin[g]) ? old.met[g] : 0), was = fins.map((_, g) => shineOf(g)); p.fin = fins.map((f, g) => (f || !metal(old.fin[g]) ? f : old.fin[g])); p.met = was.slice();
        run(fade, (u) => { const e = sm(u); for (let g = 0; g < 16; g++) { p.pal[g].copy(from.pal[g]).lerp(to.pal[g], e); p.bulk[g] = from.bulk[g] + (to.bulk[g] - from.bulk[g]) * e; p.met[g] = metal(fins[g]) ? 1 - (1 - was[g]) * (1 - e) * (1 - e) : was[g] * (1 - e * e); } }, () => { p.pal = to.pal; p.bulk = to.bulk; p.fin = fins; p.met = fins.map(() => 1); }); }
      /* Swapped places (Marcus, 2 Dec: "no particles, just swap round so you can see it"): the same people in a new
         order slide from their old places to their new ones, easing in and out, like a carousel turning. The one going
         round the end dips smaller on the way, as if passing behind the others. */
      const reorder = prev.length > 1 && prev.length === people.length && people.every((p, i) => prev.some((o) => o.id === p.id)) && people.some((p, i) => prev[i].id !== p.id);
      const oldX = reorder ? prev.map((o, i) => slots[i]?.x ?? 0) : null;
      ts = people.map((_, i) => ts[i] || 0);
      if (open >= people.length) { open = -1; ts = ts.map(() => 0); if (inOver) settle(); }
      if (open >= 0) setWho(people[open]);
      showName();
      layout();
      if (reorder) { const n = people.length;
        people.forEach((p, i) => { const was = prev.findIndex((o) => o.id === p.id), from = oldX[was] - (slots[i]?.x ?? 0); p.slideX = from; p.round = Math.abs(was - i) === n - 1 && n > 2 ? 1 : 0; });
        run(650, (u) => { const e = sm(u); for (const p of people) { p.slideK = 1 - e; p.dip = p.round ? Math.sin(Math.PI * u) : 0; } }, () => { for (const p of people) { p.slideX = 0; p.slideK = 0; p.dip = 0; } }, true); } /* steady: the redraw that starts it never eats the first frames */
      dirty = true; kick();
    },
    // Build these people's bodies in the background ahead of time (friends, once their levels are known), so a page
    // that shows them later draws them at once.
    prepare(list) { for (const p of list || []) want(strong ? shapeOf(p, avgOf(p, GROUPS)) : null, p.sex === 'female'); },
    // { pick: true, face: 0 | Math.PI }: picking muscles; everyone stands still facing that side. { pick: false }: back to normal.
    // { pick: true, spin: true }: the same see-through view, still turning (Focus in Train together).
    /* The best lift (Marcus, 31 Dec: "turning to dust and then turning to hold 290. And then continue"): made ready ahead (true when it is), then you go to dust where
       you stand and the same dust becomes you with that weight in your hands; '' is the way back. liftStop: at once, for whoever skips. */
    async liftReady(kg, till = 9000) { const from = performance.now(), wait = (ms = 60) => new Promise((done) => setTimeout(done, ms)), up = () => { const p = people[0]; return p && geoFor(p.shape, p.fem); }, own = () => { const g = up(); return lift && g && lift.of(g, 'top') && lift.steel(people[0]) ? lift.of(g, 'top') : null; }; if (dead || people.length !== 1) return false; liftKg = kg; liftLoad();
      while (!own()) { if (dead || people.length !== 1 || performance.now() - from > till) return false; await wait(); } const g = own(), one = lift.steel(people[0]), base = up(), key = `${liftKg},${people[0].cm}`; if (g.muscleGeo.userData.warm?.key === key) return g.muscleGeo.userData.warm.done; /* asked for before: the same work, once */
      /* Everything the first picture of it needs is given to the phone now, a little at a time between the pictures: in the middle of the dust it stood still for it. */
      const lamps = [new THREE.HemisphereLight(), new THREE.DirectionalLight()], draw = async (lit, ...meshes) => { const apart = new THREE.Scene(); if (lit) apart.add(...lamps); /* as in the figure's own scene, or the phone builds the same steel twice */ for (const mesh of meshes) { mesh.frustumCulled = false; apart.add(mesh); } try { await renderer.compileAsync(apart, cam); await drawOnce([[apart, cam]]); } catch {} }, still = () => !dead && people.length === 1 && own()?.muscleGeo === g.muscleGeo;
      const p = people[0], k = height / (p.cm / 100), bars = one.flatMap((m) => (m.isMesh ? [m] : m.children)), steps = [true, false].flatMap((lit) => bars.map((m) => () => draw(lit, new THREE.Mesh(m.geometry, m.material)))).concat([() => draw(false, new THREE.Mesh(g.muscleGeo, depthC)), () => draw(false, new THREE.Mesh(g.ctxGeo, depthC)),
        () => draw(true, new THREE.Points(morphFor(p, base, g, one[0], { x: k / p.wx, k, y: lift.kit.GRIP.top[1], z: lift.kit.GRIP.top[2] }).geometry, morphMat))]), after = [
        () => { const set = solidSet(); if (!set) return null; const { rest, only } = partsOf(g.muscleGeo, set); return draw(false, ...[rest, only].filter((x) => x.drawRange.count).map((x) => new THREE.Mesh(x, depthC))); }, () => brain.made && draw(false, new THREE.Mesh(lift.nervesFor(nervesOf(p.shape, p.fem), 'top'), depthC)), () => { lift.cordBent('top'); }];
      const go = async (list) => { for (const step of list) { await step(); await wait(40); if (!still()) return false; } return true; }, warm = g.muscleGeo.userData.warm = { key, done: go(steps).then((ok) => { if (ok) go(after); else if (g.muscleGeo.userData.warm === warm) g.muscleGeo.userData.warm = null; return ok; }) }; return warm.done; },
    /* One movement: you come loose where you stand, the same grains go to where they are in the lift while the bar forms, and you are solid again with it in
       your hands. Until 1 Jan you went away first and came back after, 2 s in all. '' is the same way back. edge: there are words from here on. */
    /* Whole, it is as sharp as the screen can be. How it turns: roll, above. till: when the way back begins, performance.now() */
    liftDust(to, ms = 1150, edge = 0, till = 0) { const p = people[0], up = p && geoFor(p.shape, p.fem), cloud = up && morphs.get(up.muscleGeo)?.cloud; if (dead || !cloud || people.length !== 1) { if (!to) this.liftStop(); return Promise.resolve(); }
      const go = ++dustGo, way = (k) => (to ? k : 1 - k), part = (u, from, end) => sm(Math.min(1, Math.max(0, (u - from) / (end - from)))); face = null; if (!to) liftSharp(false); const was = morph?.u ?? 1, skip = morph ? 1 - was : 0; /* turned round halfway, on a slow phone: from where it is, never a jump */ let there = false; if (to) liftEdge = edge ? edge - canvas.getBoundingClientRect().left : 0;
      if (to && !roll) { angle = Math.atan2(Math.sin(angle), Math.cos(angle)); const room = Math.max(1800, (till || 0) - performance.now() - ms) * IDLE / 16.7, whole = Math.max(-1.05, Math.min(-0.3, LAST - room)); roll = { v: 0, body: angle, lift: whole - Math.max(0, ms - 260) * IDLE / 16.7, home: null }; }
      else if (to) roll.home = null;
      else { roll ||= { v: 1, body: angle, lift: angle, home: null }; const from = roll.body, far = ms * IDLE / 16.7 / 2; roll.home = skip ? (u) => from * (1 - sm(Math.min(1, Math.max(0, (u - skip) / (1 - skip))))) : (u) => -far * (1 - u) ** 2; roll.body = roll.home(skip); }
      const at = (u) => { const gone = part(u, 0.04, 0.44), back = part(u, 0.5, 0.94), t = Math.min(1, Math.max(0, (u - 0.08) / 0.8)); morph = { u, cloud, fit: roll ? roll.lift : 0, at: TOP_AT, k: way(to ? part(u, 0.1, 0.72) : part(u, 0.28, 0.9)) /* the whole bar fits by the time it is there */, t: way(t), solid: Math.max(1 - gone, back), brain: Math.max(1 - part(u, 0, 0.1), part(u, 0.87, 1)), grains: part(u, 0, 0.16) * (1 - part(u, 0.74, 0.98)) };
        if (!there && u >= 0.47) { there = true; liftKeep = Boolean(to); liftOn = to; } dirty = true; };
      at(skip); return new Promise((done) => run(ms * (1 - skip), (u) => { if (go === dustGo) at(skip + (1 - skip) * u); }, () => { const mine = go === dustGo; if (mine) { morph = null; lifted = '?'; /* it is put in its place anew */ liftKeep = Boolean(to); liftOn = to; if (!to) { liftKg = 290; liftEdge = 0; roll = null; if (!drag && !steered) { angle = 0; face = 0; } } else liftSharp(true); dirty = true; kick(); } done(mine); }, true)); },
    liftStop() { if (!liftKeep && !morph) return; dustGo++; roll = null; liftSharp(false); if (!drag && !steered) face = 0; morph = null; lifted = '?'; liftKeep = false; liftOn = ''; liftEdge = 0; liftKg = 290; dirty = true; kick(); },
    setLift(on) { const to = on === 'on' || on === 'top' ? on : ''; if (dead || liftKeep || liftOn === to) return; if (!hold) angle = to === 'top' ? 0 : to ? FRONT : liftOn ? 0.5 : angle; liftOn = to; if (liftOn) liftLoad(); measured = false; dirty = true; kick(); }, // the lift in place of the standing figure (Developer list)
    setMode({ pick = false, face: to = null, spin = false } = {}) {
      /* compared with what was asked, not with face itself: hands that turned everyone cleared face, and every redraw of
         Train together then turned them back (2 Dec: "they don't turn in Train together") */
      const next = pick ? 1 : 0, turning = Boolean(pick && spin), asked = pick && !turning ? to : null; if (next === pickTo && asked === faceAsked && turning === pickSpin) return; rest = false;
      pickTo = next; pickSpin = turning; face = asked; faceAsked = asked; hold = Boolean(pick) && !turning; if (!pick || turning) speed = reduced.matches ? 0 : 0.0001;
      dirty = true; kick();
    },
    // 'brain' is picked like a muscle: nothing moves, the muscles become lines, and the brain with its cord and nerves lights
    // up. Going in to the notes is its own step (brainSet).
    // now: the mouse is on it. It stands there in the very next picture, whole, nothing fades (Marcus, 28 Dec: "the figure should react instantly. No latency").
    setSelected(key, now = false) {
      const g = GROUPS.indexOf(key) + 1; const glow = key === 'brain' && brain.made ? 1 : 0; if (g === selGroup && glow === brain.glowTo && !now) return; brain.glowTo = glow; spunSincePick = false;
      if (sel.y > 0.01) { sel.z = sel.x; sel.w = sel.y; } sel.y = 0; if (g) sel.x = g; selGroup = g;
      if (now) allNow();
      showName();
      dirty = true; kick();
    },
    // Anatomy on a page: flesh, the muscles stay while CNS is on; bare, they step back without it. Nothing turns or stops for it.
    anatomy(flesh, bare, now = false) { const a = flesh ? 1 : 0, b = bare ? 1 : 0; if (dead || (brain.fleshTo === a && brain.bareTo === b && !now)) return; brain.fleshTo = a; brain.bareTo = b; if (now) allNow(); dirty = true; kick(); },
    // Level-up. The figure turns to the side the muscle is on; the muscle drains from the top down, takes the new
    // colour and size, builds up from the bottom slice by slice with a lit edge, then one shimmer runs over it.
    // via: the levels it passed on the way, [{ color, level, fin }], for a muscle that went up more than one (Marcus, 2 Jan 2027: "show the purple
    // one too, like show from green, purple to red … maybe 1.5"): each builds up quickly and stands a moment, viaMs for all of them together, and
    // the next one climbs over it, so nothing drains twice. The last one is as full as ever.
    levelUp(index, key, color, level, fin = 0, pace = 1, via = [], viaMs = 0) { const p = people[index], g = GROUPS.indexOf(key) + 1; if (!p || !g || dead) return Promise.resolve();
      return new Promise((res) => { const fx = p.fx = { on: new Array(16).fill(0), t: 1.001, s: -1, k: 0, up: true }; fx.on[g] = 1;
        const was = { face, hold }; face = BACK.has(key) ? Math.PI : 0; hold = true; speed = 0;
        const end = () => { clearFx(fx); face = was.face; hold = was.hold; if (!hold) speed = reduced.matches ? 0 : 0.0001; dirty = true; kick(); res(); };
        /* One clock for all its parts, so they never add up to more than planned and the next muscle keeps its beat. When the machine stood still a moment it goes on
           from the picture you saw last, a third quicker until it is on time again: no color on the way is ever jumped over (Marcus, 2 Jan 2027: "i missed complete animation") */
        let from = null, last = 0, told = 0, part = 0, most = Infinity; const gaps = [], clock = (now) => { if (from === null) from = last = now; const gap = now - last; if (gap > 0) { gaps.push(gap); if (gaps.length > 4) gaps.shift(); last = now;
          const step = Math.min(gap, Math.max(50, 1.6 * Math.min(...gaps))); told += Math.min(most, step + Math.max(0, Math.min(step * 0.35, now - from - told - step))); } return told; };
        const then = (ms, step, done, shows = 0) => { const one = run(ms, step, done); one.clock = clock; one.from = part; part += one.ms; most = shows ? one.ms / shows : Infinity; }; /* shows: a level on the way is in at least so many pictures, however slow */
        const each = via.length ? viaMs / via.length : 0, steps = [...via.map((one) => ({ ...one, ms: each * 0.65, rest: each * 0.35 })), { color, level, fin, ms: 1800 }];
        const wear = (one, size) => {
          let q = p; while (q.next) q = q.next; /* the figure was given its colours again while the muscle drained: the new one is on screen, and the old one took the new colour, so it built back in the old (Marcus, 30 Dec: "it becomes purple. It should become red") */
          q.pal = q.pal.slice(); q.pal[g] = new THREE.Color(one.color); q.fin = q.fin.slice(); q.fin[g] = one.fin || 0; q.finOwn = q.finOwn.slice(); q.finOwn[g] = one.fin || 0; q.met = q.met.slice(); q.met[g] = 1; q.has = q.has.slice(); q.has[g] = 1; q.bulk = q.bulk.slice(); q.bulk[g] = size(q); };
        const sizeOf = (one) => (q) => bulkOf(key, one.level, q.fem);
        const build = (n) => { const one = steps[n], under = steps[n - 1], last = n === steps.length - 1;
          const size = (e) => (q) => { const to = sizeOf(one)(q); return under ? sizeOf(under)(q) + (to - sizeOf(under)(q)) * e : to; };
          if (under) { fx.keep = new Array(16).fill(0); fx.keep[g] = 2; fx.keepColor = new THREE.Color(under.color); }
          wear(one, size(0));
          then(one.ms * pace, (u) => { fx.t = 1.001 * (0.15 * u + 0.85 * sm(u)); fx.k = Math.sin(Math.PI * u); if (via.length) wear(one, size(sm(u))); /* also when the figure is given its colours again on the way: it never shows the last one early */ }, () => { fx.k = 0; fx.t = 2; fx.keep = null;
            if (last) then(900 * pace, (u) => { fx.s = -0.2 + 1.4 * sm(u); }, end); else then(one.rest * pace, () => wear(one, sizeOf(one)), () => { fx.t = 0; build(n + 1); }, 2); }, last ? 0 : 5); };
        then(560 * pace, (u) => { fx.t = 1.001 * (1 - sm(u)); }, () => build(0)); }); },
    // Who you were steps out of who you are, half see-through as a ghost, to the left, and the two look at each other (Marcus, 30 Dec: "make like a ghost thing
    // showing you like you January 1st and you now. So it comes out of you like a ghost thing … and they are looking at each other"). then, now: people as in
    // setPeople. duoOff(): the ghost goes back into the body. Both end with a promise.
    async duo(then, now, ms = 1900) { if (dead) return; const [one, two] = [then, now].map((p) => want(strong ? shapeOf(p, avgOf(p, GROUPS)) : null, p.sex === 'female')); await Promise.all([one, two]); if (dead) return; handle.setPeople([then, now]); duo = { k: 0, turn: 1.15 }; face = 0; hold = true; speed = 0; dirty = true; kick();
      await new Promise((done) => run(ms, (u) => { if (duo) duo.k = u; dirty = true; }, done, true)); },
    duoGap: () => duo?.gap || 0, /* how far each stands from the middle: their names stand over them */
    duoOff(now, ms = 800) { if (dead || !duo) return Promise.resolve(); const from = duo.k;
      return new Promise((done) => run(ms, (u) => { if (duo) duo.k = from * (1 - u); dirty = true; }, () => { if (!duo) return done(); duo = null; handle.setPeople([now]); hold = false; speed = reduced.matches ? 0 : 0.0001; face = null; done(); }, true)); },
    // Aura's drop: each person builds muscle group by muscle group, every group exactly as a level-up builds one muscle
    // (its own height, 24 slices: the smooth path; a whole-body sweep was choppy and left the GPU slow). seqs is a list
    // of orders, one per person in squad order, round again for more people: [[['calves'], ['quads', 'hamstrings'], …], …].
    // Groups waiting their turn are hidden (uGrowOn 2), the group building uses the clock, built ones are done (0).
    // stagger (ms): people start one after another from first; the promise ends when the last one stands.
    // shine: how bright the light that runs over each body once it stands (1 as a level-up; Aura's drop shines more).
    // ghost: built on the see-through figures (pick view): each group turns solid as it builds, the rest stays
    // see-through, never plain white (Marcus, 28 Nov). shine 0: no light at the end (Aura shines everyone at the drop).
    // only: just that person (index), so each person can start and finish on their own clock.
    // flow: one steady climb through all the groups, without the little stop each of them ends with (eight of those in under two seconds looked
    // like lag; Marcus, 2 Jan). built: called when the last group stands, before the light. glow: how long that light takes.
    buildSeq(seqs, ms = 3600, { stagger = 0, first = 0, shine = 1, ghost = false, only = -1, plainWait = false, flow = false, built = null, glow = shine > 1 ? 1500 : 900 } = {}) { if (dead || !people.length || !seqs?.length) return Promise.resolve();
      const order = people.map((_, i) => i).sort((a, b) => (a === first ? -1 : b === first ? 1 : a - b));
      const one = (p, wait, i) => new Promise((res) => {
        const steps = seqs[i % seqs.length].map((keys) => keys.map((k) => GROUPS.indexOf(k) + 1).filter((g) => g && (!ghost || p.has[g]))).filter((gs) => gs.length);
        const fx = { on: new Array(16).fill(0), t: 0, s: -1, k: 0, shine: shine || 1, plain: !ghost || plainWait }; /* plainWait: muscles not built yet stay plain see-through, no colour until their turn */ for (const gs of steps) for (const g of gs) fx.on[g] = 2;
        if (ghost) { p.pick = p.pick.slice(); for (const gs of steps) for (const g of gs) p.pick[g] = 0; }
        p.fx = fx; dirty = true;
        const each = ms / Math.max(1, steps.length);
        const step = (n) => { if (n >= steps.length) { fx.k = 0; fx.t = 2; fx.on = fx.on.map((v) => (v ? 1 : 0)); if (!shine) { clearFx(fx); dirty = true; kick(); res(); return; } run(glow, (u) => { fx.s = -0.2 + 1.4 * sm(u); }, () => { clearFx(fx); dirty = true; kick(); res(); }); return; }
          fx.on = fx.on.slice(); for (const g of steps[n]) fx.on[g] = 1; fx.t = 0;
          // No swell: the colour climbs, the muscle keeps its shape.
          run(each, (u) => { fx.t = 1.001 * (0.15 * u + 0.85 * sm(u)); }, () => { stands(n); step(n + 1); }); };
        const stands = (n) => { fx.on = fx.on.slice(); for (const g of steps[n]) fx.on[g] = 0; if (ghost) { p.pick = p.pick.slice(); for (const g of steps[n]) p.pick[g] = 1; } };
        /* one clock for all of them: a group that is done hands over inside the same picture, so none is lost between two */
        const through = () => { let n = -1; const turn = (to) => { if (n >= 0) stands(n); n += 1; if (n < to) return turn(to); fx.on = fx.on.slice(); for (const g of steps[n]) fx.on[g] = 1; };
          run(ms, (u) => { const way = Math.min(steps.length - 0.0001, (0.8 * u + 0.2 * sm(u)) * steps.length), to = Math.floor(way); if (to > n) turn(to); fx.t = 1.001 * (way - to); }, () => { stands(n); built?.(); step(steps.length); }); };
        if (wait > 0) run(wait, () => {}, () => (flow && steps.length ? through() : step(0))); else if (flow && steps.length) through(); else step(0); });
      return Promise.all(order.filter((i) => only < 0 || i === only).map((i, k) => one(people[i], k * stagger, i))).then(() => {}); },
    // Aura. Everyone's muscles in keys (all of them when keys is null) build up together, as in a level-up.
    // from 'feet': heights are measured over the whole body, so it is one sweep from the soles to the crown.
    // stagger (ms): people build one after another in the order given by first (an index, e.g. whoever made the plan),
    // each with its own clock, so the reveal travels across the squad; the promise ends when the last one stands.
    buildIn(keys, from, ms = 1900, { stagger = 0, first = 0 } = {}) { const gs = (keys || GROUPS).map((k) => GROUPS.indexOf(k) + 1).filter(Boolean); if (!gs.length || dead) return Promise.resolve();
      const order = people.map((_, i) => i).sort((a, b) => (a === first ? -1 : b === first ? 1 : a - b));
      const one = (p, wait) => new Promise((res) => { const fx = { on: new Array(16).fill(0), t: 0, s: -1, k: 0, body: from === 'feet' }; for (const g of gs) fx.on[g] = 1; if (fx.body) fx.on[0] = 1;
        p.fx = fx; dirty = true;
        const go = () => run(ms, (u) => { const e = 0.15 * u + 0.85 * sm(u); fx.t = 1.001 * e; fx.k = Math.sin(Math.PI * u); }, () => { fx.k = 0; fx.t = 2;
          run(900, (u) => { fx.s = -0.2 + 1.4 * sm(u); }, () => { clearFx(fx); dirty = true; kick(); res(); }); });
        if (wait > 0) run(wait, () => {}, go); else go(); });
      return Promise.all(order.map((i, k) => one(people[i], k * stagger))).then(() => {}); },
    // Aura before the drop: everyone starts hidden and fades in see-through one after another (first = who leads),
    // so the whole squad stands there when the drop hits. null shows everyone again at once.
    // delay: ms before the first one starts. Everyone else follows stagger ms apart, each taking ms to come in.
    // firstLead: extra wait for the first one only (the others come that much sooner relative to it).
    // Everyone breaks into dust and streams back in (Aura, after the drop): out over outMs, then mid() (the new look,
    // while no one is visible), then each forms again from their own side over inMs.
    reform(outMs = 1100, gap = 250, inMs = 1800, mid = null) { if (dead || !people.length) return Promise.resolve();
      return new Promise((res) => { for (const [i, p] of people.entries()) { p.dust = true; aimStream(p, i); const g = geoFor(p.shape, p.fem); if (g) dustFor(g.muscleGeo, g.ctxGeo); } const from = people.map((p) => p.appear ?? 1);
        run(outMs, (u) => { people.forEach((p, i) => { p.appear = (from[i] ?? 1) * (1 - u); }); }, () => { if (mid) mid();
          run(gap, () => {}, () => { people.forEach((p, i) => aimStream(p, i));
            run(inMs, (u) => { for (const p of people) p.appear = Math.max(0.003, u); }, () => { for (const p of people) { p.appear = 1; p.formedAt = performance.now(); } res(); }); }); });
        dirty = true; kick(); }); },
    // Palms together in hand mode (Marcus, 29 Nov): everyone breaks into dust that streams away off the screen and
    // stays gone; gather() streams them back. Each call takes over from wherever the last one is, mid-way too.
    prepareDust() { dustWanted = true; warmSoon(); },
    scatter(ms = 1400) { if (dead || !people.length) return; const go = ++dustGo, from = people.map((p) => p.appear ?? 1);
      for (const [i, p] of people.entries()) { p.dust = true; aimStream(p, i); const g = geoFor(p.shape, p.fem); if (g) dustFor(g.muscleGeo, g.ctxGeo); }
      run(ms, (u) => { if (go === dustGo) people.forEach((p, i) => { p.appear = (from[i] ?? 1) * (1 - u); }); }, () => { if (go === dustGo) for (const p of people) p.appear = 0; }, true);
      dirty = true; kick(); },
    // Back from dust (hands apart, Marcus 30 Nov: "it still flashes a little right before it gets built"): the dust is
    // ready before the first grain moves, the clock is steady (a busy frame from the hand tracking no longer makes it
    // jump ahead), and it starts and ends softly.
    gather(ms = 1700) { if (dead || !people.length) return; const go = ++dustGo, from = people.map((p) => p.appear ?? 1);
      for (const [i, p] of people.entries()) { p.dust = true; aimStream(p, i); const g = geoFor(p.shape, p.fem); if (g) dustFor(g.muscleGeo, g.ctxGeo); }
      warmDust();
      run(ms, (u) => { if (go === dustGo) people.forEach((p, i) => { p.appear = Math.max(0.003, (from[i] ?? 0) + (1 - (from[i] ?? 0)) * sm(u)); }); }, () => { if (go === dustGo) for (const p of people) { p.appear = 1; p.formedAt = performance.now(); } }, true);
      dirty = true; kick(); },
    appearIn(stagger, ms = 900, first = 0, delay = 0, firstLead = 0, given = null, dust = false) { if (dead) return;
      if (stagger === null) { for (const p of people) delete p.appear; layout(); dirty = true; kick(); return; }
      const order = given?.length === people.length ? given : people.map((_, i) => i).sort((a, b) => (a === first ? -1 : b === first ? 1 : a - b));
      const mid = (people.length - 1) / 2;
      for (const [i, p] of people.entries()) { p.appear = 0; p.dust = dust; p.formedAt = 0; aimStream(p, i); if (dust) { const g = geoFor(p.shape, p.fem); if (g) dustFor(g.muscleGeo, g.ctxGeo); else want(p.shape, p.fem).then(() => { const ready = geoFor(p.shape, p.fem); if (ready && !dead) dustFor(ready.muscleGeo, ready.ctxGeo); }); } } layout(); // the clouds are made now, at the tap, not mid-entrance
      order.forEach((i, k) => { const p = people[i]; p.enterFrom = dust ? 0 : given ? (i < mid ? -1 : i > mid ? 1 : k % 2 ? 1 : -1) : k % 2 ? 1 : -1; // from their own side (dust forms in place)
        // From dust: only once this person's own body shape and its dust are ready (a stand-in shape's dust swapped
        // for the real one mid-way and flickered), and steady, so it always plays from the first grain to the last.
        const now = () => { let q = p; while (q.next) q = q.next; return q; }; /* the person as they are now, after any recolour */
        const start = () => run(ms, (u) => { now().appear = dust ? u : 1 - Math.pow(1 - u, 2); }, () => { now().appear = 1; now().formedAt = performance.now(); }, dust);
        const go = () => { if (!dust || dead) return start(); const g = geoFor(now().shape, now().fem); if (g) { dustFor(g.muscleGeo, g.ctxGeo); warmDust(); return start(); } want(now().shape, now().fem).then(() => { if (dead) return; const ready = geoFor(now().shape, now().fem); if (ready) { dustFor(ready.muscleGeo, ready.ctxGeo); warmDust(); } start(); }); };
        const wait = k * stagger + delay + (k ? 0 : firstLead); if (wait > 0) run(wait, () => {}, go); else go(); });
      dirty = true; kick(); },
    // Everyone glows: one bright light runs up every muscle of every body at the same moment (Aura's drop).
    shineAll(shine = 2.6, ms = 1800) { if (dead) return; for (const p of people) { const fx = { on: p.has.map((v, g) => (g && v ? 1 : 0)), t: 2, s: -1, k: 0, shine }; p.fx = fx; // only muscles with a colour: an untrained one turned solid for the shine, then vanished
      run(ms, (u) => { fx.s = -0.2 + 1.4 * sm(u); }, () => { clearFx(fx); dirty = true; kick(); }); } dirty = true; kick(); },
    // Aura's drop: everyone's colours paint over their see-through bodies in one smooth sweep across the whole body,
    // from the feet up, the head down or out from the hands (dirs, one per person in squad order), slices as fine as a
    // level-up's (240 over the body), so no steps or lines. Muscles without a colour stay see-through.
    sweep(dirs, ms = 6000, keep = [], { ease = false } = {}) { if (dead) return Promise.resolve(); const keepOn = new Array(16).fill(0); for (const k of keep) { const g = GROUPS.indexOf(k) + 1; if (g) keepOn[g] = 1; }
      return Promise.all(people.map((p, i) => new Promise((res) => {
        const dir = { feet: 0, head: 1, hands: 2 }[dirs[i % dirs.length]] || 0;
        const fx = { on: p.has.map((v, g) => (g && v ? 1 : 0)), t: 0, s: -1, k: 0, body: true, dir, keep: keepOn }; p.fx = fx;
        p.pick = p.pick.map(() => 0); dirty = true;
        // One steady speed from the lowest coloured muscle to the top of the shoulders, so they fill on the last frame
        // (an eased sweep over the whole height rushed through the middle and was done 1.5 s before the drop). The
        // tops of the traps, up the neck, fill with the drop's shine.
        const ud = muscle.geometry.userData, lo = BODY_LO[0], span = BODY_HI[0] - lo, gs = fx.on.map((v, g) => (v ? g : 0)).filter(Boolean);
        const bot = Math.min(...gs.map((g) => ud.lo[g])), top = Math.max(...gs.filter((g) => GROUPS[g - 1] !== 'traps').map((g) => ud.hi[g]));
        const from = gs.length ? (dir === 1 ? 1 - (top - lo) / span : (bot - lo) / span) : 0, to = gs.length ? (dir === 1 ? 1 - (bot - lo) / span : (top - lo) / span) : 1.001;
        /* ease: starts and lands softly, still mostly one steady speed (the day's muscles in Aura, Marcus 4 Dec: smoother) */
        run(ms, (v) => { const u = ease ? 0.45 * v + 0.55 * v * v * (3 - 2 * v) : v; fx.t = dir === 2 ? 1.001 * u : from + (to - from) * u; }, () => { p.pick = p.has.slice(); clearFx(fx); dirty = true; kick(); res(); });
      }))).then(() => {}); },
    // Smoothly back to see-through: every solid muscle drains from the top down (as a level-up starts), then is
    // see-through again.
    drainAll(ms = 900) { if (dead) return Promise.resolve();
      return Promise.all(people.map((p) => new Promise((res) => {
        const fx = { on: p.pick.map((v, g) => (g && v ? 1 : 0)), t: 1.001, s: -1, k: 0 }; p.fx = fx; dirty = true;
        run(ms, (u) => { fx.t = 1.001 * (1 - sm(u)); }, () => { p.pick = p.pick.map(() => 0); clearFx(fx); dirty = true; kick(); res(); });
      }))).then(() => {}); },
    hideAll() { for (const p of people) p.appear = 0; layout(); dirty = true; kick(); },
    throwSpin(s) { speed = reduced.matches ? 0 : s; hold = false; face = null; kick(); },
    // Aura: everyone turns to show a muscle while it's painted (an upper back painted from the front was never seen).
    faceMuscle(key) { if (dead) return; face = BACK.has(key) ? Math.PI : 0; hold = true; speed = 0; kick(); },
    // Exodia mode: your hand turns everyone and your two hands zoom, straight away (no easing, no lag on our side).
    // The camera gives the tracker 30 frames a second and a MacBook's screen draws 120 (Marcus, 2 Dec: choppy): set
    // straight away, the figure stood still for three frames and jumped on the fourth. Now each move is the aim, and
    // every screen frame glides towards it within about one camera frame (steerGlide in tick), so the figure moves
    // on every frame and still stops where your hand stops. angleNow and zoomNow give the aim, so moves add up exactly.
    angleNow() { return aimA ?? angle; },
    steer(a, z) { if (dead) return; if (typeof a === 'number') { steered = true; rest = false; } const now = performance.now(), gap = now - steerAt; steerAt = now; if (gap < 400) steerGap += (Math.max(4, gap) - steerGap) * 0.3; /* a dim room drops the Mac camera to 15 frames a second: the glide stretches with it */
      if (typeof a === 'number') { vAim = gap < 500 ? (a - lastAim) / Math.max(8, gap) : 0; lastAim = a; aimA = a; aimAt = now; speed = 0; hold = true; face = null; } if (typeof z === 'number') { const own = brain.onTo ? brain.zoom : 1; aimZ = Math.max(0.6 * own, Math.min(2.2 * own, z)); } dirty = true; kick(); },
    // Vision Pro style (2 Dec): let go of a pinch mid-turn and everyone keeps spinning that way, slowing down; pinch again to catch them.
    throwSpin(v) { if (dead) return; steered = false; aimA = null; vA = 0; face = null; hold = false; rest = false; speed = Math.max(-0.3, Math.min(0.3, v)); kick(); },
    catchSpin() { if (dead) return; steered = true; if (aimA !== null) aimA = angle; vA = 0; speed = 0; hold = true; face = null; dirty = true; kick(); },
    letGo() { steered = false; hold = false; speed = reduced.matches ? 0 : 0.0001; kick(); },
    zoomNow() { return aimZ ?? handZoom; },
    // Tilt mode: seen from above (positive) or below, in radians; set straight away like the hands.
    /* 3D view: where your head is (see look above); lookOff eases back to the normal camera. */
    lookAt(x, y, z = 1) { if (dead) return; eye.to = 1; eye.tx = Math.max(-1.6, Math.min(1.6, x)); eye.ty = Math.max(-1.6, Math.min(1.6, y)); eye.tz = z; kick(); },
    lookOff() { if (dead) return; eye.to = 0; eye.tx = 0; eye.ty = 0; eye.tz = 1; kick(); },
    tilt(x) { if (dead) return; tiltX = Math.max(-0.9, Math.min(0.9, x)); dirty = true; kick(); },
    tiltBack(ms = 600) { const from = tiltX; if (Math.abs(from) < 0.001) return; run(ms, (u) => { tiltX = from * (1 - sm(u)); dirty = true; }, () => { tiltX = 0; dirty = true; }); kick(); },
    zoomBack(ms = 600) { aimZ = null; if (brain.onTo) { brain.reach = 1; kick(); return; } const from = handZoom, fromPan = panY; if (Math.abs(from - 1) < 0.001 && Math.abs(fromPan) < 1e-4) return; run(ms, (u) => { handZoom = from + (1 - from) * sm(u); panY = fromPan * (1 - sm(u)); dirty = true; }, () => { handZoom = 1; panY = 0; dirty = true; }); kick(); },
    // A muscle picked by hand (Marcus, 2 Dec): zoom in a little and move the camera to it (up for the traps, down for
    // the calves), the head never past the top and the feet kept while there's room; zoom in further and they go.
    focus(key, zoom = 1.35, ms = 650) { if (dead) return; const g = GROUPS.indexOf(key) + 1, i = open >= 0 ? open : 0, r = place(i); if (!g || !r) return;
      const ud = (people[i] && geoFor(people[i].shape, people[i].fem))?.muscleGeo?.userData || muscle.geometry.userData; aimZ = null;
      const z = Math.max(handZoom, zoom), half = height / 2 * z * 1.03, view = r.h / 2 / r.ppu, mid = ((ud.lo[g] + ud.hi[g]) / 2 - center.y) * z;
      const to = view >= half ? 0 : Math.max(-half + view, Math.min(half - view, mid)) - frameY(r, z); /* the whole body fits: no move */
      const fromZ = handZoom, fromPan = panY; run(ms, (u) => { const e = sm(u); handZoom = fromZ + (z - fromZ) * e; panY = fromPan + (to - fromPan) * e; dirty = true; }); face = BACK.has(key) ? Math.PI : 0; hold = true; speed = 0; aimA = null; vA = 0; kick(); },
    // Both fists (Marcus, 2 Dec): everything back as it started, in one glide: facing you, normal size, centred,
    // level, every muscle shown; then the slow turn again.
    reset(ms = 700) { if (dead) return; aimA = null; vA = 0; aimZ = null; steered = false;
      if (brain.onTo) { const fromT = tiltX; brain.reach = 1; brain.shown = false; brain.rest = brain.whole ? 0.5 : FIRST; rest = false; hold = true; speed = 0; face = null; run(ms, (u) => { tiltX = fromT * (1 - sm(u)); dirty = true; }, () => { tiltX = 0; dirty = true; }); kick(); return; }
      const fromZ = handZoom, fromPan = panY, fromT = tiltX, fromA = angle, rest0 = liftOn ? FRONT : 0.5, toA = Math.round((angle - rest0) / (2 * Math.PI)) * 2 * Math.PI + rest0;
      face = null; hold = true; speed = 0; handle.setSelected(null);
      run(ms, (u) => { const e = sm(u); handZoom = fromZ + (1 - fromZ) * e; panY = fromPan * (1 - e); tiltX = fromT * (1 - e); angle = fromA + (toA - fromA) * e; dirty = true; }, () => { handZoom = 1; panY = 0; tiltX = 0; hold = false; speed = reduced.matches ? 0 : 0.0001; dirty = true; kick(); }); kick(); },
    // Aura stopped: whatever was still building or shining stops here, so a new Aura starts clean.
    calm() { anims.length = 0; for (const p of people) p.fx = null; face = null; hold = false; dirty = true; kick(); },
    stance(from) { if (from && !dead) { ({ angle, speed, rest } = from); aimA = null; vA = 0; dirty = true; kick(); } return { angle, speed, rest }; },
    expand(index) { doExpand(index); return inOver; }, // is it open? no: nobody to show yet
    collapse() { doCollapse(); },
    // Which side of the figures faces you right now: 'front' or 'back'.
    facing() { return Math.cos(angle) < 0 ? 'back' : 'front'; },
    destroy() {
      if (dead) return; dead = true; clearTimeout(lostTimer); cancelAnimationFrame(raf); if (io) io.disconnect(); if (ro) ro.disconnect();
      document.removeEventListener('visibilitychange', onVis); window.removeEventListener('resize', onWin); document.removeEventListener('keydown', onKey);
      if (hostEl) { hostEl.classList.remove('body3dHost'); listen(hostEl, false); } canvas.remove(); over.remove(); infoEl.remove();
      clearTimeout(headTimer); if (brain.made) { brain.made.dispose(); brain.solid.material.dispose(); brain.made = brain.scene = brain.solid = brain.headOf = null; }
      muscleMat.dispose(); xrayMat.dispose(); for (const m of [...stillMats, stillOdd, stillXray]) m.dispose(); ctxMat.dispose(); breastMat.dispose(); bGeo.dispose(); hullMat.dispose(); handMat.dispose(); nerveGeos.forEach((geo) => geo.dispose()); depthM.dispose(); depthC.dispose(); for (const m of dMeshes) if (m.material.isShaderMaterial) m.material.dispose(); veilMat.dispose(); ghostMat.dispose(); renderer.dispose(); renderer.forceContextLoss(); // the geometry is shared with other views and stays
    },
    // For tests and tuning only.
    debug: {
      setAngle(a) { aimA = null; vA = 0; angle = a; speed = 0; hold = true; dirty = true; size(); render(); },
      state: () => ({ angle, open, inOver, W, H, hostW, hostH, running: Boolean(raf), dpr: DPR, pr, asked, tired, found: [...found], most: DPR_OPEN, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, lost: renderer.getContext().isContextLost(), canvas }),
      still: (on) => { if (on !== undefined) stillOn = on; return stillOn; }, // the quicker way to draw solid muscles, on or off
      colours: () => people.map((p) => Object.fromEntries(GROUPS.map((key, i) => [key, { colour: p.pal[i + 1].getHexString(), fin: p.fin[i + 1] }]))), // what each muscle is drawn with (tools/colours-check.cjs)
      slides: () => people.map((p) => Math.round((p.slideX || 0) * (p.slideK ?? 1))),
      pick: (i, x, y) => { const g = pick(i, x, y); return typeof g === 'string' || !g ? g : GROUPS[g - 1]; },
    },
  };
  return handle;
}

// ---------- the background builder ----------
// This file also runs as a worker (loadAssets starts it): it reads the model once and builds a reshaped body when
// asked, then hands back the finished arrays, so the page's own thread never spends a frame on it.
if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  let base = null;
  self.onmessage = async ({ data }) => {
    try {
      base ||= Promise.all([import(THREE_URL), readModel()]).then(([THREE, buf]) => ({ THREE, parts: parseGlb(THREE, buf) }));
      const { THREE, parts } = await base, s = data.shape, sl = s ? slimAt(s.a, s.t) : null;
      const fn = sl ? (data.fem ? (x, y, z) => FEMALE(...sl(x, y, z)) : sl) : FEMALE, sp = data.plain ? parts : parts.map((o) => femalePart(THREE, o, fn));
      const pack = (geo) => ({ attrs: Object.entries(geo.attributes).filter(([name]) => !/^aRest/.test(name)).map(([name, a]) => [name, a.array, a.itemSize]), index: geo.index.array, around: [...geo.boundingBox.min.toArray(), ...geo.boundingBox.max.toArray(), ...geo.boundingSphere.center.toArray(), geo.boundingSphere.radius], user: { lo: geo.userData.lo, hi: geo.userData.hi, pid: geo.userData.pid, names: geo.userData.names, n0: geo.userData.n0, coarse: geo.userData.coarse, ...(geo.userData.head ? { head: geo.userData.head } : {}) } });
      const skin = merge(THREE, sp.filter((o) => /context/.test(o.name))), tall = data.tall || skin.boundingBox.max.y - skin.boundingBox.min.y;
      const own = merge(THREE, sp.filter((o) => !/context/.test(o.name)), tall * 0.022), muscle = pack(data.rich ? rounder(own) : own), ctx = pack(skin);
      const moved = [...muscle.attrs, ...ctx.attrs].map(([, array]) => array.buffer).concat(muscle.index.buffer, ctx.index.buffer);
      self.postMessage({ key: data.key, muscle, ctx }, [...new Set(moved)]);
    } catch (error) { self.postMessage({ key: data.key, error: String(error?.message || error) }); }
  };
}

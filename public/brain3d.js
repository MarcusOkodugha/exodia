// The brain, the spinal cord and the nerves inside Exodia's 3D body. body3d.js loads this only when the app asks for a
// brain; it is drawn with the body's own camera, spin and light, so the two are one figure.
//
// Every kind of note lies in one direction (Marcus, 26 Dec): Projects in front, Thoughts at the back and Movement underneath are in the
// middle, on both sides; To do, Finds and Memories are left, Ideas and People right (theme.css names, never a hex here). SECTIONS says which part of a
// real brain holds which notes and why; `face` is how far the figure turns to show it: below 0 its left side, above 0 its right,
// `both` when it is in the middle, on either side. Movement has the cerebellum and the cord, which starts in it (Marcus, 26 Dec): its nerves run to the muscles, in the muscles' own
// level colours.
//
// Model: BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan. Thinned out, folds shaded and
// placed in Exodia's figure (models/brain-dust.bin, made by tools/brain-dots.cjs). The cord and nerves are drawn here in code.

// The dots are fetched as soon as this file is, while the figure is still being built.
const brainFile = () => fetch('/models/brain-dust.bin').then((answer) => { if (!answer.ok) throw new Error('brain ' + answer.status); return answer.arrayBuffer(); });
const early = brainFile().catch(() => null);
export const SECTIONS = [
  { id: 'work', color: '--clay', face: 0.55, both: true }, // the names, the real parts and what they do: BRAIN_PARTS in js/21-brain.js, in the same order
  { id: 'todo', color: '--exodiaInk', face: -1.6 },
  { id: 'ideas', color: '--mindIdeas', face: 1.6 },
  { id: 'finds', color: '--mindFinds', face: -1.7 },
  { id: 'people', color: '--mindPeople', face: 1.7 },
  { id: 'thoughts', color: '--mindThoughts', face: 2.6, both: true },
  { id: 'training', color: '--avatar4', face: 2.6, both: true },
  { id: 'memories', color: '--mindMemories', face: -1.3 },
  { id: 'cord', color: '--avatar4', face: 2.6, both: true }, // the same place as Movement: picked together
];
const CORD = [[0.735, -0.0255], [0.70, -0.029], [0.66, -0.0305], [0.62, -0.036], [0.56, -0.060], [0.50, -0.073], [0.44, -0.073], [0.38, -0.064], [0.32, -0.049], [0.26, -0.031], [0.205, -0.023]];
// Where the cord begins: from its top up into the cerebellum, so what flows down it comes out of there (Marcus, 26 Dec: "you really feel
// like the neurons are coming from a source"). ROOT is the share of a stream's way that lies in there: 6 of its 39 steps.
const TOP = [[0.735, -0.0255], [0.742, -0.0268], [0.749, -0.0310], [0.756, -0.0375]], ROOT = 6 / 39;
export const BRAIN_AT = { x: 0, y: 0.815, z: -0.008, long: 0.19, high: 0.146 };
// The way a nerve takes from the cord to its muscles: where it leaves the cord, then the joints it passes (right side).
const A = [0.075, 0.605, -0.03], B = [0.165, 0.555, -0.035], C = [0.232, 0.285, -0.035], H = [0.045, 0.06, -0.055];
const ROUTES = { traps: [0.69, []], shoulders: [0.65, [A, [0.16, 0.575, -0.03]]], rearDelts: [0.645, [A, [0.15, 0.55, -0.075]]], chest: [0.63, [A, [0.12, 0.54, 0.02]]], biceps: [0.635, [A, B, [0.2, 0.44, -0.012]]], triceps: [0.62, [A, B, [0.205, 0.42, -0.07]]], forearms: [0.61, [A, B, C]],
  upperBack: [0.56, [[0.05, 0.545, -0.095]]], abs: [0.42, [[0.09, 0.39, -0.075], [0.135, 0.31, 0.02]]], lowerBack: [0.33, [[0.03, 0.27, -0.06]]], glutes: [0.215, [[0.02, 0.12, -0.05], H]], quads: [0.24, [[0.03, 0.15, -0.03], [0.085, 0.03, 0.01], [0.105, -0.1, 0.02]]], adductors: [0.23, [[0.03, 0.14, -0.03], [0.06, 0.0, 0.01]]], hamstrings: [0.21, [[0.015, 0.12, -0.045], H, [0.085, -0.08, -0.06]]], calves: [0.205, [[0.015, 0.12, -0.045], H, [0.085, -0.1, -0.06], [0.09, -0.42, -0.055]]] };

// Down to the foot it goes inside the shin and the ankle: straight from the calf to the toes it ran through the air (Marcus, 26 Dec: "some
// kind of nerve going from the calf to the foot that is outside the body"; tools/flesh-check.cjs).
const ANKLE = [[0.09, -0.6, -0.05], [0.094, -0.72, -0.05], [0.088, -0.79, -0.048], [0.085, -0.835, -0.02]];
// Out to the shoulders the same: down inside the neck first, never across the air between the neck and the shoulder.
const NECK = [[0.028, 0.645, -0.03], [0.042, 0.6, -0.05]];

const NOISE = `float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`;
// Where the brain is hot: soft clouds, a few centimetres wide, that drift slowly through it (about 0 to 1).
const HOT = `float hot(vec3 p, float t){ p *= 34.0; float a = sin(p.x * 1.0 + 1.7 * sin(p.y * 0.7 + t * 0.21)) + sin(p.y * 1.2 + 1.3 * sin(p.z * 0.8 - t * 0.17)) + sin(p.z * 1.1 + 1.5 * sin(p.x * 0.9 + t * 0.13)); return smoothstep(-0.9, 1.9, a); }`;
// The body's own light (body3d.js: a hemisphere and one sun), so the brain sits in the same room.
const LIGHT = `vec3 bodyLight(vec3 n){ return mix(vec3(0.68, 0.64, 0.54), vec3(1.0), n.y * 0.5 + 0.5) * 0.70 + 0.35 * max(dot(n, normalize(vec3(2.0, 3.0, 4.0))), 0.0); }`;

/* how bright a part is before you have put anything in it (Marcus, 26 Dec: "more dim until you've actually added something in that zone") */
export const EMPTY = 0.34;
// The light on the line you travel along, the same outside and inside (Marcus, 26 Dec: "make that line blast twice as clearly so you
// really see it light up"): a spark runs ahead (comet), the stretch behind it stays lit (tail) and you see where the rest goes (road).
// uGo: how far along, uGoK: how much light, it ebbs away once you are there. t, aE and vC as in both shaders.
export const TRIP = `float ahead = 1.0 - step(0.5, abs(aE.x - uGoE.x) + abs(aE.y - uGoE.y)), back = 1.0 - step(0.5, abs(aE.x - uGoE.y) + abs(aE.y - uGoE.x)), way = mix(t, 1.0 - t, back), on = max(ahead, back) * uGoK, comet = on * exp(-pow((way - uGo) / 0.026, 2.0)), tail = on * step(way, uGo) * exp((way - uGo) / 0.42), road = on * step(uGo, way);`;
// The blast on that line (Marcus, 26 Dec: "you should really feel it. It should be like a blast on that line where the connection is"): a
// thick beam behind the light, a glow round its front, sparks it throws off, and a burst where it starts and where it lands. The same outside
// and inside. aB: how far along the line, which kind of dot (0 beam, 1 glow, 2 spark, 3 start, 4 landing), its own number; aV: the way it flies.
export const BLAST = `attribute vec3 aB, aV; attribute vec2 aP; uniform float uGo, uGoK;
  float blastOn, blastBig, blastWhite;
  vec3 blast(vec3 p){ float gone = uGo - aB.x, kind = aB.y, r = aB.z, lit = step(0.0, gone) * uGoK * uGoK, late = 1.0 - uGoK, front = exp(-pow(gone / (gone > 0.0 ? 0.09 : 0.02), 2.0));
    blastOn = blastBig = blastWhite = 0.0;
    if (kind < 0.5) { blastOn = uGoK * front + lit * exp(-gone / 0.8) * (0.35 + 0.35 * r); blastBig = 2.4 + 3.4 * r + 2.6 * front; blastWhite = 0.8 * front + 0.35 * exp(-gone / 0.3); return p + aV * (0.0008 + 0.0014 * front); }
    if (kind < 1.5) { front = exp(-pow(gone / 0.075, 2.0)); blastOn = 0.055 * uGoK * front; blastBig = 30.0 + 34.0 * r; blastWhite = 0.12; return p; }
    if (kind < 2.5) { float age = max(0.0, gone) + 0.6 * late; blastOn = lit * exp(-age * (3.4 + 3.0 * r)); blastBig = 1.8 + 3.4 * r * r; blastWhite = 0.7 * exp(-age * 5.0); return p + aV * (0.006 + 0.012 * r) * (1.0 - exp(-age * 7.0)); }
    float out2 = kind < 3.5 ? min(1.0, uGo * 3.2) : late; blastOn = (kind < 3.5 ? step(0.001, uGo) * uGoK : step(0.995, uGo)) * (1.0 - out2) * (1.0 - out2); blastBig = 2.0 + 4.0 * r * r + 5.0 * (1.0 - out2) * (1.0 - r); blastWhite = 0.8 * (1.0 - out2);
    return p + aV * (0.008 + 0.016 * r) * (1.0 - pow(1.0 - out2, 3.0)); }`;
// The light also falls on the dust it passes. uLamp: where it is, and how strong.
export const LAMP = `uniform vec4 uLamp; float lamp(vec3 p){ if (uLamp.w < 0.01) return 0.0; vec3 d = p - uLamp.xyz; return uLamp.w * exp(-dot(d, d) / 0.00042); }`;
// The outline of the part you are at (Marcus, 26 Dec: "What is selected, it needs to be more clear. Maybe you have to outline that section"):
// a clear line of light all the way round it, the same outside and inside. The part is drawn as one flat shape into a small picture
// nobody sees, and the line is where that shape ends, so it follows the part from every side. Only while a part is picked.
// calm: how much the line smooths over small folds, in px. fine: how many px one point of that small picture is. see: how a place in the brain becomes a place on the screen; pieces: [part, geometry] of what is a part, with aIn: how much of it a point is.
export function makeRim(THREE, { pieces, uniforms = {}, see = 'vec4 see(vec3 p){ return projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', add = false, calm = 1.4, fine = 1, clear }) {
  const shape = new THREE.Scene(), scene = new THREE.Scene(), cam = new THREE.Camera(), flat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, uniforms, vertexShader: `${see} attribute float aIn; varying float vOut, vIn; void main(){ gl_Position = see(position); vOut = step(8.0, gl_Position.x); vIn = aIn; }`, fragmentShader: 'varying float vOut, vIn; void main(){ if (vOut > 0.0 || vIn < 0.5) discard; gl_FragColor = vec4(1.0); }' });
  const meshes = pieces.map(([part, geometry]) => { const one = new THREE.Mesh(geometry, flat); one.part = part; one.frustumCulled = false; one.matrixAutoUpdate = false; shape.add(one); return one; }); shape.matrixWorldAutoUpdate = false;
  /* everything is worked out only in the box the part lies in, and the shape only when it or the view moved */
  const uBox = { value: new THREE.Vector4(0, 0, 1, 1) }, BOX = 'uniform vec4 uBox; varying vec2 vUv; void main(){ vUv = mix(uBox.xy, uBox.zw, uv); gl_Position = vec4(vUv * 2.0 - 1.0, 0.0, 1.0); }';
  const U = { uBox, uShape: { value: null }, uTone: { value: new THREE.Color() }, uA: { value: 0 }, uPx: { value: 1 }, ...clear.uniforms };
  const line = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor, uniforms: U,
    vertexShader: BOX,
    fragmentShader: `${CLEAR} uniform sampler2D uShape; uniform vec3 uTone; uniform float uA, uPx; varying vec2 vUv;
      void main(){ vec2 one = texture2D(uShape, vUv).rg; float here = one.r, far = (here - 0.5) / max(length(vec2(dFdx(here), dFdy(here))) * uPx, 0.004), edge = 1.0 - smoothstep(0.55, 1.45, abs(far)); /* far: px from the edge */
        float glow = 0.46 * one.g * (1.0 - smoothstep(0.35, 0.65, here)); if (edge + glow < 0.004) discard;
        gl_FragColor = vec4(mix(uTone, vec3(1.0, 0.985, 0.955), 0.42 * edge), 1.0);
        #include <colorspace_fragment>
        float a = min(1.0, edge + glow) * uA * airy(vec4(vUv * 2.0 - 1.0, 0.0, 1.0), 0.5); gl_FragColor = vec4(gl_FragColor.rgb * a, a * edge); }` })); line.frustumCulled = false; scene.add(line);
  const B = { uBox, uShape: { value: null }, uStep: { value: new THREE.Vector2() }, uRound: { value: new THREE.Vector2() } }, soft = new THREE.Scene(), softMat = new THREE.ShaderMaterial({ /* uStep: across, then down; 0 at last, which lays the glow round it beside it */ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: B, vertexShader: BOX,
    fragmentShader: 'uniform sampler2D uShape; uniform vec2 uStep, uRound; varying vec2 vUv; void main(){ float sum = 0.0, all = 0.0; if (uRound.x > 0.0) { for (int i = 0; i < 8; i++) { float a = float(i) * 0.7854 + 0.2; sum += texture2D(uShape, vUv + vec2(cos(a), sin(a)) * uRound).r; } gl_FragColor = vec4(texture2D(uShape, vUv).r, sum / 8.0, 0.0, 1.0); return; } for (int i = -4; i <= 4; i++) { float k = float(i) / 1.8, w = exp(-0.5 * k * k); sum += w * texture2D(uShape, vUv + uStep * k).r; all += w; } gl_FragColor = vec4(sum / all, 0.0, 0.0, 1.0); }' }); { const one = new THREE.Mesh(line.geometry, softMat); one.frustumCulled = false; soft.add(one); }
  let picture = null, half = null; const clearWas = new THREE.Color();
  /* power: how much of it, 0 to 1. wide, high: the picture's size on the screen in CSS pixels, px: how many of the screen's own in one. view: what it depends on, so a view that
     stands still costs nothing. at: where the brain stands. */
  let was = []; const spot = new THREE.Vector3(), all = new THREE.Matrix4();
  const boxOf = (camera, part, at, w, h) => { if (!at) { uBox.value.set(0, 0, 1, 1); return; } let [x0, y0, x1, y1] = [1, 1, 0, 0]; all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(at);
    for (const { part: own, geometry: { boundingBox: { min, max } } } of meshes) if (own === part) for (let i = 0; i < 8; i++) { spot.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(all); const x = spot.x / 2 + 0.5, y = spot.y / 2 + 0.5; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const [mx, my] = [14 / w, 14 / h], cut = (v) => Math.min(1, Math.max(0, v)); uBox.value.set(cut(x0 - mx), cut(y0 - my), cut(x1 + mx), cut(y1 + my)); };
  const draw = (renderer, camera, { part, power, tone, wide, high, px, view, at = null }) => { if (part < 0 || power < 0.01) return; const [w, h] = [wide, high].map((v) => Math.max(2, Math.round(v / fine)));
    const now = [part, w, h, ...view.flatMap((one) => (typeof one === 'number' ? one : one.toArray()))], moved = !picture || now.length !== was.length || now.some((v, i) => Math.abs(v - was[i]) > 1e-6);
    const calmed = calm / fine; U.uTone.value.copy(tone); U.uA.value = power; U.uPx.value = px; const auto = renderer.autoClear; renderer.autoClear = false;
    if (moved) { was = now; if (at) camera.updateMatrixWorld(); boxOf(camera, part, at, w, h);
      picture ||= new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: false }); half ||= picture.clone(); if (picture.width !== w || picture.height !== h) { picture.setSize(w, h); half.setSize(w, h); }
      for (const one of meshes) { one.visible = one.part === part; if (at) one.matrixWorld.copy(at); }
      const target = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(); renderer.getClearColor(clearWas); renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(picture); renderer.clear(); renderer.render(shape, camera);
      for (const [from, to, x, y] of [[picture, half, calmed / w, 0], [half, picture, 0, calmed / h], [picture, half, 0, 0]]) { B.uShape.value = from.texture; B.uStep.value.set(x, y); if (x || y) B.uRound.value.set(0, 0); else B.uRound.value.set(6 / w / fine, 6 / h / fine); renderer.setRenderTarget(to); renderer.clear() /* what an earlier box left behind showed as a line of its own */; renderer.render(soft, cam); }
      renderer.setRenderTarget(target); renderer.setClearColor(clearWas, alpha); U.uShape.value = half.texture; }
    renderer.render(scene, cam); renderer.autoClear = auto; };
  return { draw, ready: (renderer, camera) => Promise.all([renderer.compileAsync(shape, camera), renderer.compileAsync(soft, cam), renderer.compileAsync(scene, cam)]), dispose() { picture?.dispose(); half?.dispose(); softMat.dispose(); flat.dispose(); line.material.dispose(); line.geometry.dispose(); } };
}
// Words in the brain stand in clear air (Marcus, 27 Dec: "there's some kind of black behind the text ... it feels cheap and old"): nothing
// dark is laid behind them, the dust itself goes quiet where they stand, one grain sooner than the next so no edge shows, and wakes when
// they move on. Under a name a good part of the light stays and the quiet is no taller than the letters, or it is a black box again (Marcus, 28 Dec: "we just have black boxes inside the head"); under the list it goes quiet and is still seen, softly,
// with nothing that ends in a line (Marcus, 29 Dec: "why the hell is it ultra black behind this now?"). One small
// picture of the screen says where, 8 px to a point: red under a name, green under the list, where the notes' own dots go out too.
// CLEAR for a shader: airy(where it is on the screen, the grain's own number 0 to 1) is how much of the light is left; airyDot for a note's dot.
export const CLEAR = `uniform sampler2D uClear; uniform vec4 uClearAt; vec2 clearOf(vec4 p){ return texture2D(uClear, (p.xy / p.w * vec2(0.5, -0.5) + 0.5) * uClearAt.zw + uClearAt.xy).rg; } float airy(vec4 p, float r){ vec2 c = clearOf(p); return (1.0 - 0.78 * smoothstep(0.35 * r, 0.35 * r + 0.6, c.r)) * (1.0 - 0.84 * smoothstep(0.3 * r, 0.3 * r + 0.7, c.g)); } float airyDot(vec4 p){ return 1.0 - clearOf(p).g; }`;
const CLEAR_PX = 8, CLEAR_SOFT = 20, CLEAR_MS = 90;
export function makeClear(THREE) {
  const uniforms = { uClear: { value: null }, uClearAt: { value: new THREE.Vector4(0, 0, 1, 1) } }, held = new Map(); let wide = 0, high = 0, data = null, last = 0, drawn = '';
  const sized = (w, h) => { [wide, high] = [Math.max(1, Math.ceil(w / CLEAR_PX)), Math.max(1, Math.ceil(h / CLEAR_PX))]; data = new Uint8Array(wide * high * 2); uniforms.uClear.value?.dispose(); const one = new THREE.DataTexture(data, wide, high, THREE.RGFormat); one.minFilter = one.magFilter = THREE.LinearFilter; one.unpackAlignment = 1; one.needsUpdate = true; uniforms.uClear.value = one; };
  sized(1, 1);
  /* areas: name -> [left, top, right, bottom] in px of a screen of w by h, and a fifth, how softly it ends, for the list. True while it still changes */
  const step = (w, h, now, areas, at = false) => {
    if (!areas.size && !held.size) return false;
    if (wide !== Math.ceil(w / CLEAR_PX) || high !== Math.ceil(h / CLEAR_PX)) { sized(w, h); drawn = ''; }
    const k = at ? 1 : 1 - Math.exp(-Math.min(60, Math.max(0, now - last)) / CLEAR_MS); last = now; let moves = false;
    for (const [name, area] of areas) { const one = held.get(name); if (one) one.area = area; else held.set(name, { area, much: 0 }); }
    for (const [name, one] of held) { const to = areas.has(name) ? 1 : 0; one.much += (to - one.much) * k; if (Math.abs(to - one.much) < 0.02) one.much = to; else moves = true; if (!to && !one.much) held.delete(name); }
    const is = [...held.values()].map(({ area, much }) => `${area.map(Math.round)} ${much.toFixed(2)}`).join(); if (is === drawn) return moves; drawn = is;
    data.fill(0);
    for (const { area: [l, t0, r, b0, soft], much } of held.values()) { const line = soft ? 0 : 5, t = t0 + line, b = b0 - line; /* as tall as its letters */
      const by = soft || CLEAR_SOFT, x0 = Math.max(0, Math.floor((l - by) / CLEAR_PX)), x1 = Math.min(wide - 1, Math.ceil((r + by) / CLEAR_PX)), y0 = Math.max(0, Math.floor((t - by) / CLEAR_PX)), y1 = Math.min(high - 1, Math.ceil((b + by) / CLEAR_PX));
      for (let y = y0; y <= y1; y++) { const py = (y + 0.5) * CLEAR_PX, dy = Math.max((t - py) / by, (py - b) / by, 0); if (dy >= 1) continue;
        for (let x = x0; x <= x1; x++) { const px = (x + 0.5) * CLEAR_PX, dx = Math.max(l - px, px - r, 0) / by, off = Math.min(1, Math.hypot(dx, dy)), v = 255 * much * (1 - off * off * (3 - 2 * off)), i = (y * wide + x) * 2 + (soft ? 1 : 0); if (v > data[i]) data[i] = v; } }
    }
    uniforms.uClear.value.needsUpdate = true; return moves;
  };
  return { uniforms, step, dispose() { uniforms.uClear.value.dispose(); } };
}
/* how strong a part's light must be before its line shows: on the way from one part to the next only one has it */
export const rimOf = (lights) => { let part = 0; for (let i = 1; i < 8; i++) if (lights[i] > lights[part]) part = i; const k = Math.max(0, (lights[part] - 0.6) / 0.4); return { part, power: k * k * (3 - 2 * k) }; };
// Lets the page draw and answer the finger between two pieces of setup.
const rest = () => new Promise((done) => setTimeout(done, 0));

export async function makeBrain(THREE, { groups, theme, groupVerts }) {
  const buf = await early || await brainFile();
  // Made ahead (tools/brain-dots.cjs): the surface, a little larger and softer than a real brain, and the dots on it, all at the
  // same distance from each other.
  const dv = new DataView(buf), [nv, ni, G] = [4, 8, 12].map((o2) => dv.getUint32(o2, true)), c = [16, 20, 24].map((o2) => dv.getFloat32(o2, true)), e = dv.getFloat32(28, true);
  let o = 32; const take = (Kind, count) => { const list = new Kind(buf, o, count); o += count * Kind.BYTES_PER_ELEMENT; return list; }, real = (q) => { const list = new Float32Array(q.length); for (let i = 0; i < q.length; i++) list[i] = q[i] / 32767 * e + c[i % 3]; return list; }, unit = (n8) => { const list = new Float32Array(n8.length); for (let i = 0; i < n8.length; i++) list[i] = n8[i] / 127; return list; };
  const pos = real(take(Int16Array, nv * 3)), gp = real(take(Int16Array, G * 3)), idx = take(Uint16Array, ni), nor = unit(take(Int8Array, nv * 3)), gn = take(Int8Array, G * 3), sec = take(Uint8Array, nv), aO = Float32Array.from(take(Uint8Array, nv), (v) => v / 255), gs = take(Uint8Array, G), go = take(Uint8Array, G);
  let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

  await rest();
  const sum3 = SECTIONS.map(() => [0, 0, 0, 0]); for (let i = 0; i < nv; i++) { const m = sum3[sec[i]]; m[0] += SECTIONS[sec[i]].both ? 0 : pos[i * 3]; m[1] += pos[i * 3 + 1]; m[2] += pos[i * 3 + 2]; m[3]++; }
  const centre = sum3.map((m) => new THREE.Vector3(m[0], m[1], m[2]).divideScalar(m[3] || 1));
  centre[8].set(0, 0.45, -0.07); for (const low of [3, 4]) centre[low].y += 0.012; centre[7].set(0.026, 0.785, 0.014); /* where their names stand inside: Memories lies in front of the lower half of Finds */

  // What a finger meets when it lands on the brain. It is never drawn: the dust lies only on the outside, so what turns away from
  // you fades by itself, and the phone is spared 65 000 triangles in every picture (22 Dec).
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.userData.sec = sec;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, visible: false })); mesh.visible = false; /* both: when the phone took the graphics away in the middle of getting ready, it stayed on and the brain was one white shape (Marcus, 23 Dec) */

  const col = SECTIONS.map((s) => new THREE.Color(theme(s.color, '#C96442')));
  const U = { uCol: { value: col }, uOn: { value: new Array(9).fill(1) }, uSel: { value: new Array(9).fill(0) }, uAny: { value: 0 }, uDark: { value: 0 }, uSeen: { value: 1 }, uTime: { value: 0 }, uPx: { value: 1 }, uFine: { value: 0 }, uNear: { value: 1 }, uDeep: { value: 0 }, uIn: { value: 0 }, uDpr: { value: 1 }, uHit: { value: new Array(9).fill(0) }, uFull: { value: new Array(9).fill(1) }, uParis: { value: new Array(9).fill(0) }, uWake: { value: 9 }, uStem: { value: new THREE.Vector4() }, uBg: { value: new THREE.Color(theme('--bg', '#FAF9F5')) }, uDive: { value: new THREE.Vector4() }, uHole: { value: 1 }, uLamp: { value: new THREE.Vector4() } }, clear = makeClear(THREE); Object.assign(U, clear.uniforms);
  // Day and night colours: at night each part is a light, so its colour is lifted until it glows on black.
  const day = SECTIONS.map(() => new THREE.Color()), night = SECTIONS.map(() => new THREE.Color()), hsl = {};
  const recolour = () => SECTIONS.forEach((part, i) => { day[i].set(theme(part.color, '#C96442')); day[i].getHSL(hsl, THREE.SRGBColorSpace); const pale = hsl.l > 0.72; if (pale) night[i].setHSL((hsl.h + 0.97) % 1, Math.min(1, hsl.s * 1.05), 0.80, THREE.SRGBColorSpace); else night[i].setHSL(hsl.h, Math.min(0.86, hsl.s * 1.25 + 0.12), Math.min(0.84, 0.5 + (hsl.l - 0.35) * 0.76), THREE.SRGBColorSpace); }); /* a pale colour stays light, never brown; the others get clean and bright; dark blue stays the darkest */
  recolour();
  const GLOW = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const FADE = `uniform vec3 uCol[9]; uniform float uAny; uniform float uDark; uniform float uHit[9];`;

  // Paris lighting: the Eiffel Tower on the hour. Some of the dust that is already there flashes white at random, each flash
  // sharp at once and gone in a blink, over the part's own light. r: the grain's own number; how: how strong it is now (0 to 1).
  const PARIS = `float paris(float r, float how, float time){ if (how < 0.004) return 0.0; float q = fract(r * 311.7), tick = time * (5.0 + 4.0 * q) + q * 97.0, n = floor(tick); return how * step(0.91, fract(sin(n * 12.9898 + r * 4375.85) * 43758.5453)) * exp(-4.0 * fract(tick)); }`;

  // The brain is drawn with dust: fine grains in many sizes, thick on the crown of a fold, thin in it, and an empty strip between
  // one part and the next, so you tell them apart by their shape and not only by their colour. Fine threads of dots follow the folds
  // with light running along them, and grains flash now and then like glitter. The part you pick burns; the others go down.
  const shuffle = (n) => { const o2 = new Uint32Array(n).map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, was = o2[i]; o2[i] = o2[j]; o2[j] = was; } return o2; };
  const gr = new Float32Array(G); for (let i = 0; i < G; i++) gr[i] = gs[i] + rnd() * 0.98;
  const dots = new THREE.BufferGeometry(); dots.setAttribute('position', new THREE.BufferAttribute(gp, 3)); dots.setAttribute('normal', new THREE.BufferAttribute(gn, 3, true)); dots.setAttribute('aR', new THREE.BufferAttribute(gr, 1)); dots.setAttribute('aO', new THREE.BufferAttribute(go, 1, true));
  U.uGrain = { value: 1 };
  const grain = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} ${HOT} ${PARIS} ${LAMP} ${CLEAR} uniform float uNear, uDeep, uIn, uTime, uDpr, uGrain, uWake, uSeen, uHole, uSel[9], uParis[9], uFull[9]; uniform vec4 uStem, uDive; attribute float aR, aO; varying vec4 vC;
      void main(){ int code = int(aR), kind = code / 16, s = code - kind * 16; float r1 = fract(aR) / 0.98, r2 = fract(r1 * 91.7), r3 = fract(r1 * 437.3), heat = hot(position, uTime), sel = uSel[s], shore = kind == 1 ? 1.0 : 0.0, thread = kind == 2 ? 1.0 : 0.0;
        vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position + normal * 0.0012, 1.0); gl_Position = projectionMatrix * mv; gl_Position.z -= 0.0004 * gl_Position.w;
        float face = smoothstep(-0.05, 0.75, n.z);
        face = max(face, 0.32 * sel * uAny); /* the part you are at is whole also where it turns away from you: turned round it was an empty shape */
        /* on the way through: the dust between you and the light opens, and the far wall inside shows */
        float open = 1.0; if (uDive.w > 0.001) { vec3 off = (mv.xyz - uDive.xyz) / uHole; float before = smoothstep(-0.15, 0.45, off.z); open = 1.0 - uDive.w * before * (1.0 - smoothstep(0.55, 1.15, length(off.xy))); face = max(face, 0.6 * uDive.w * (1.0 - before)); }
        float high = s >= 6 ? 0.6 + 0.4 * aO : smoothstep(0.36, 0.85, aO), keep = mix(1.0, mix(mix(0.13, 0.05, uDeep), 1.0, sel), uAny);
        float lights = uParis[s], glint = paris(r1, lights, uTime) * smoothstep(-0.2, 0.3, n.z);
        float deep = s == 7 ? 1.0 : 0.0; if (s == 7) keep *= max(max(sel, lights), 0.8 * uIn); /* deep inside: in the brain it glows through the part before it (Marcus, 26 Dec), on Home it is seen when you pick it */
        keep *= mix(1.0, mix(${EMPTY}, 1.0, max(uFull[s], sel)), uIn); /* nothing in it yet: dim, only in the brain itself, never on Home */
        float big = r2 * r2 * r2 * r2, star = step(0.985, r3), key = 0.42 + 0.8 * max(dot(n, normalize(vec3(-0.25, 0.62, 0.74))), 0.0);
        float along = 0.5 + 0.5 * sin(uTime * 1.1 - position.z * 74.0 + position.y * 52.0 + 2.0 * sin(position.x * 46.0 + uTime * 0.31)), wave = along * along * along * along; /* thought, running through */
        float flash = 0.5 + 0.5 * sin(uTime * (1.1 + 2.3 * r2) + r1 * 628.0); flash *= flash; flash *= flash; flash *= flash; flash *= flash; flash *= step(0.62 - 0.35 * sel, r3); /* glitter */
        vec3 c0 = uCol[s]; float grey = dot(c0, vec3(0.30, 0.55, 0.15)); vec3 pure = max(vec3(0.0), grey + (c0 - grey) * 1.35);
        float night = face * key * (mix(0.34, 1.05, high) + 0.40 * big + 0.25 * shore + thread * (0.18 + 0.9 * wave) + 0.42 * wave * high + 0.30 * heat * high + 0.55 * star) * (1.0 + 1.1 * sel) + face * flash * (0.9 + 0.5 * sel), day = mix(0.05, 1.0, face) * min(1.0, mix(0.42, 0.85, high) + 0.3 * shore + 0.25 * thread + 0.3 * sel);
        vec3 cn = mix(pure, vec3(1.0, 0.97, 0.94), min(0.92, (0.04 + 0.16 * wave * high + 0.30 * thread * wave + 0.40 * star) * (1.0 - 0.6 * sel) + 0.85 * flash)), cd = mix(pure * 0.86, vec3(1.0), 0.10 * smoothstep(0.8, 1.2, key));
        float woke = exp(-pow((distance(position, uStem.xyz) / uStem.w - uWake * 1.5) / 0.16, 2.0)) * (1.0 - uWake) * step(uWake, 1.0) * face; /* one wave of light from the stem out, as it wakes on Home */
        day = min(1.0, day + 0.5 * woke); night += 0.6 * woke;
        night = night * (1.0 - 0.28 * lights) + 3.4 * glint; day = min(1.0, day + 0.25 * lights + glint); keep = max(keep, min(1.0, 0.7 * lights * uAny + glint)); cn = mix(cn, vec3(1.0, 0.985, 0.96), min(1.0, 1.6 * glint));
        float near2 = lamp(position); night += 1.5 * near2; keep = max(keep, min(1.0, near2)); cn = mix(cn, vec3(1.0, 0.97, 0.92), 0.4 * min(1.0, near2));
        float a = clamp(mix(day, night * mix(0.75, 1.0, uNear), uDark) * keep, 0.0, 1.0) * uSeen * open; float air = airy(gl_Position, r2); a *= air; cn = mix(pure, cn, air); vC = vec4(mix(cd, cn, uDark) * (1.0 + uHit[s] * 1.5), a);
        gl_PointSize = a < 0.02 ? 0.0 : clamp(uDpr * uGrain * mix(0.7, 1.0, face) * (0.86 + 0.55 * r2 + 1.75 * big + 0.9 * star + 1.1 * flash - 0.15 * thread + 0.5 * wave * thread) * (1.0 + (0.30 + 0.35 * deep) * sel) * (1.0 + 0.75 * woke) + uDpr * glint * (3.0 + 4.6 * r2) * mix(0.7, 1.0, uNear), uDpr * 0.9, 20.0); }`,
    fragmentShader: `uniform float uDark, uAny; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = vC.a * smoothstep(1.0, 0.45, r); if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * mix(1.0, 0.35 + 0.45 * uAny, uDark)); /* at night light adds to light; less so in a picked part, so its colour stays its own */
      }` })); grain.renderOrder = 2; grain.frustumCulled = false;
  // The light around the dust: large, very faint puffs, a few hundred, so each part has a soft glow of its own colour.
  const HZ = 420, hazeGeo = new THREE.BufferGeometry(); hazeGeo.setAttribute('position', new THREE.BufferAttribute(gp.slice(0, HZ * 3), 3)); hazeGeo.setAttribute('aR', new THREE.BufferAttribute(gr.slice(0, HZ), 1));
  const haze = new THREE.Points(hazeGeo, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} ${HOT} uniform float uPx, uTime, uSeen, uIn, uSel[9], uFull[9]; attribute float aR; varying vec4 vC;
      void main(){ int s = int(aR); float r1 = fract(aR); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float keep = mix(1.0, mix(0.10, s == 7 ? 6.0 : 1.5, uSel[s]), uAny); /* Memories is small: its light reaches further */ keep *= mix(1.0, mix(0.2, 1.0, max(uFull[s], uSel[s])), uIn);
        vC = vec4(uCol[s], keep * mix(0.022, 0.003 + 0.014 * hot(position, uTime), uDark) * uSeen); gl_PointSize = clamp(uPx * (0.030 + 0.020 * r1), 2.0, 220.0); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = (exp(-r * r * 3.2) - 0.04) * vC.a; if (a < 0.0) discard; gl_FragColor = vec4(vC.rgb, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }` })); haze.renderOrder = 1; haze.frustumCulled = false;

  // One dot for every note, on the surface of its part. Its place comes from the note's own id, on the model's own points, so
  // it never moves: the same note is the same dot, today and next year. Dots on the far side shine through, weaker.
  await rest();
  /* the picked dot swells as the one before it goes back: nothing jumps while you go through your notes */
  const PICKED = 'uniform float uPickBead, uPickWas, uPickK; float picked(float i) { return max((1.0 - step(0.5, abs(i - uPickBead))) * uPickK, (1.0 - step(0.5, abs(i - uPickWas))) * (1.0 - uPickK)); }';
  const beadGeo = new THREE.BufferGeometry(), BU = { ...U, uBeads: { value: 0 }, uPickBead: { value: -1 }, uPickWas: { value: -1 }, uPickK: { value: 1 }, uGrow: { value: 1 }, uLive: { value: -1 }, uGo: { value: 0 }, uGoK: { value: 0 }, uGoE: { value: new THREE.Vector2(-9, -9) } };
  const beads = new THREE.Points(beadGeo, new THREE.ShaderMaterial({ uniforms: BU, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} ${PICKED} uniform float uPx, uDpr, uSel[9], uBeads, uTime, uGrow, uLive; attribute float aS, aI; varying vec4 vC; varying float vP;
      void main(){ int s = int(aS + 0.5); float live = 1.0 - step(0.5, abs(aI - uLive)); vP = max(picked(aI), live); vec4 mv = modelViewMatrix * vec4(position + normal * 0.0016, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal);
        float keep = max(mix(1.0, mix(0.45, 1.0, uSel[s]), uAny) * mix(0.62, 1.0, smoothstep(-0.15, 0.2, n.z)), vP) * uBeads; vC = vec4(uCol[s], keep);
        float beat = 1.0 + vP * 0.16 * sin(uTime * 4.0); gl_PointSize = keep < 0.02 ? 0.0 : clamp(uPx * 0.0150, 13.0 * uDpr, 20.0 * uDpr) * (1.0 + 0.75 * vP) * beat * mix(1.0, smoothstep(0.0, 0.35, uGrow), live); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; varying float vP; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.36, 0.27, r), glow = exp(-r * r * 3.6) - 0.028; if (glow < 0.0) discard;
        vec3 white = vec3(1.0, 0.985, 0.955), edge = mix(vC.rgb * 0.45, vC.rgb, uDark); float ring = vP * smoothstep(0.62, 0.68, r) * (1.0 - smoothstep(0.76, 0.82, r)); /* the note you are at has a ring, as its part has a line round it */ float a = max(max(core, ring), glow * mix(0.75, 0.95, uDark)); gl_FragColor = vec4(mix(edge, white, max(core, ring)), a * vC.a);
        #include <colorspace_fragment>
      }` })); beads.renderOrder = 8; beads.frustumCulled = false; beads.visible = false;
  // Notes that belong together: a thin stream of light from dot to dot, from the one part's colour into the other's.
  const linkGeo = new THREE.BufferGeometry(), STREAM = 110, links = new THREE.Points(linkGeo, new THREE.ShaderMaterial({ uniforms: BU, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} ${PICKED} ${CLEAR} uniform float uPx, uDpr, uBeads, uTime, uGrow, uLive, uGo, uGoK, uSel[9]; uniform vec2 uGoE; attribute vec4 aL; attribute vec2 aE; varying vec4 vC;
      void main(){ float t = aL.x; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float live = max(1.0 - step(0.5, abs(aE.x - uLive)), 1.0 - step(0.5, abs(aE.y - uLive))), mine = max(live, max(picked(aE.x), picked(aE.y)));
        float part = max(uSel[int(aL.y + 0.5)], uSel[int(aL.z + 0.5)]), rest = mix(0.42, mix(0.10, 0.55, part), uAny), pulse = exp(-pow((t - fract(uTime * 0.28 + aL.w) * 1.4 + 0.2) / 0.07, 2.0));
        float a = mix(mix(rest, 0.12, uLive > -0.5 ? 1.0 : max(uPickBead < -0.5 ? 0.0 : uPickK, uPickWas < -0.5 ? 0.0 : 1.0 - uPickK)), 0.95, mine) * (0.55 + 1.3 * pulse) * uBeads * airy(gl_Position, 0.5); a *= mix(1.0, step(t, uGrow) * (1.0 + 3.0 * exp(-pow((t - uGrow) / 0.05, 2.0)) * step(uGrow, 0.999)), live);
        vec3 c = mix(uCol[int(aL.y + 0.5)], uCol[int(aL.z + 0.5)], smoothstep(0.25, 0.75, t)); c = mix(c, vec3(1.0, 0.97, 0.93), uDark * (0.18 + 0.4 * pulse));
        /* you go along this one to the note at its other end: a light runs ahead with a tail behind it */
        ${TRIP}
        a += comet + tail + 0.5 * road; c = mix(c, vec3(1.0, 0.985, 0.955), min(1.0, comet + 0.35 * tail)); vC = vec4(c, clamp(a, 0.0, 1.0)); gl_PointSize = a < 0.01 ? 0.0 : uDpr * (1.5 + 1.0 * mine + 1.4 * pulse * mix(0.5, 1.0, mine) + 12.0 * comet + 5.0 * tail + 1.0 * road); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vC.a * smoothstep(1.0, 0.3, r); if (a < 0.008) discard; gl_FragColor = vec4(vC.rgb * a, a * (1.0 - uDark));
        #include <colorspace_fragment>
      }` })); links.renderOrder = 7; links.frustumCulled = false; links.visible = false;
  // The blast's own dots, laid along the lines it runs over the moment it starts. Nothing of it is drawn in between.
  const EACH = 620, MOST = 8, blastGeo = new THREE.BufferGeometry(); for (const [name, size] of [['position', 3], ['aB', 3], ['aV', 3], ['aP', 2]]) blastGeo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(EACH * MOST * size), size)); blastGeo.setDrawRange(0, 0);
  const blast = new THREE.Points(blastGeo, new THREE.ShaderMaterial({ uniforms: BU, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} ${BLAST} uniform float uPx, uDpr, uBeads; varying vec4 vC;
      void main(){ vec3 p = blast(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); vec3 c = mix(uCol[int(aP.x + 0.5)], uCol[int(aP.y + 0.5)], smoothstep(0.25, 0.75, aB.x));
        float a = clamp(blastOn, 0.0, 1.0) * uBeads; vC = vec4(mix(c, vec3(1.0, 0.985, 0.955), min(1.0, blastWhite)), a); gl_PointSize = a < 0.01 ? 0.0 : blastBig * clamp(uPx * 0.19 / 250.0, uDpr, 2.0 * uDpr); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vC.a * (exp(-r * r * 3.4) - 0.033); if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb * a, a * (1.0 - uDark));
        #include <colorspace_fragment>
      }` })); blast.renderOrder = 7; blast.frustumCulled = false; blast.visible = false;
  let beadIds = [], spots = null, ways = [];
  // The lines stay inside the skull (Marcus, 26 Dec: they "don't need to go outside"). The brain fills the skull, so its own outline,
  // drawn tight all round, is the wall: HULL says how far it reaches each way. A line bows out as it always did and leans along the wall
  // where it would have gone through it; a bow to the side, up towards the crown, keeps it an arc from every side.
  const HULL = 200, ROOM = 0.93, SOFT = 0.76; let hull = null; const arcs = new Map(), heart = new THREE.Vector3(BRAIN_AT.x, BRAIN_AT.y, BRAIN_AT.z);
  const reach = (p) => { if (!hull) { hull = []; for (let i = 0; i < HULL; i++) { const y = 1 - 2 * (i + 0.5) / HULL, r = Math.sqrt(1 - y * y), a = i * 2.39996323, n = [r * Math.cos(a), y, r * Math.sin(a)]; let far = 0; for (let v = 0; v < nv; v += 5) far = Math.max(far, (pos[v * 3] - heart.x) * n[0] + (pos[v * 3 + 1] - heart.y) * n[1] + (pos[v * 3 + 2] - heart.z) * n[2]); hull.push(n[0] / far, n[1] / far, n[2] / far); } }
    let most = 0; const x = p.x - heart.x, y = p.y - heart.y, z = p.z - heart.z; for (let i = 0; i < hull.length; i += 3) most = Math.max(most, x * hull[i] + y * hull[i + 1] + z * hull[i + 2]); return most; };
  const press = (s) => (s < SOFT ? s : ROOM - (ROOM - SOFT) * Math.exp(-(s - SOFT) / (ROOM - SOFT)));
  // The line between two dots (their places in the model): at(t, into). Worked out once, as the dots never move.
  const arcOf = (i, j) => { const key = i * nv + j; if (arcs.has(key)) return arcs.get(key);
    const A = new THREE.Vector3().fromArray(pos, i * 3), B = new THREE.Vector3().fromArray(pos, j * 3), M = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5).sub(heart), P = new THREE.Vector3(), far = A.distanceTo(B), out = M.length() || 1, side = new THREE.Vector3().subVectors(B, A).cross(M).normalize(); if (side.y < 0) side.negate();
    M.multiplyScalar((out + 0.018 + far * 0.38) / out).add(heart).addScaledVector(side, far * 0.22);
    const N = 48, list = new Float32Array((N + 1) * 3), [sA, sB] = [reach(A), reach(B)], [oA, oB] = [sA - press(sA), sB - press(sB)];
    for (let k = 0; k <= N; k++) { const t = k / N, u = 1 - t; P.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(M, 2 * u * t).addScaledVector(B, t * t); const s = reach(P); P.sub(heart).multiplyScalar(s > 0 ? (press(s) + oA * u ** 5 + oB * t ** 5) / s : 1).add(heart).toArray(list, k * 3); }
    for (let pass = 0; pass < 40; pass++) for (let q = 0; q < 3; q++) { let was = list[q]; for (let k = 1; k < N; k++) { const i = k * 3 + q, now = list[i]; list[i] = (was + 2 * now + list[i + 3]) / 4; was = now; } } /* no corners */
    const at = (t, into) => { const f = Math.min(1, Math.max(0, t)) * N, k = Math.min(N - 1, Math.floor(f)), g = f - k; return into.set(list[k * 3] + (list[k * 3 + 3] - list[k * 3]) * g, list[k * 3 + 1] + (list[k * 3 + 4] - list[k * 3 + 1]) * g, list[k * 3 + 2] + (list[k * 3 + 5] - list[k * 3 + 2]) * g); };
    arcs.set(key, at); arcs.set(j * nv + i, (t, into) => at(1 - t, into)); return at; };
  const spotOf = (note) => { spots ||= SECTIONS.map((_, p) => { const mine = []; for (let i = 0; i < nv; i++) if (sec[i] === p && aO[i] > 0.62) mine.push(i); return mine; }); const list = spots[note.section]; if (!list?.length || note.section === 8) return -1; let h = 2166136261; for (const ch of String(note.id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return list[((h ^ (h >>> 13)) >>> 0) % list.length]; };
  // notes: [{ id, section }], pairs: [[id, id]], live: the id of the note being written (its lines grow out of it).
  const setNotes = (notes, pairs = [], live = null) => {
    const at = new Map(), three = (arr, i) => [arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]], p = [], n = [], s = [], ii = []; beadIds = []; ways = []; BU.uGoE.value.set(-9, -9);
    for (const note of notes) { const i = spotOf(note); if (i < 0) continue; at.set(note.id, [i, beadIds.length]); p.push(...three(pos, i)); n.push(...three(nor, i)); s.push(sec[i]); ii.push(beadIds.length); beadIds.push(note.id); }
    for (const [name, arr, size] of [['position', p, 3], ['normal', n, 3], ['aS', s, 1], ['aI', ii, 1]]) beadGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
    const lp2 = [], ll = [], le = [], P = new THREE.Vector3();
    for (const [one, two] of pairs) { let a = at.get(one), b = at.get(two); if (!a || !b || a === b) continue; if (two === live) [a, b] = [b, a]; /* it grows out of the note being written */
      const arc = arcOf(a[0], b[0]), phase = rnd(); ways.push([a[1], b[1], arc, sec[a[0]], sec[b[0]]]);
      for (let k = 0; k < STREAM; k++) { const t = k / (STREAM - 1); arc(t, P); lp2.push(P.x, P.y, P.z); ll.push(t, sec[a[0]], sec[b[0]], phase); le.push(a[1], b[1]); } }
    for (const [name, arr, size] of [['position', lp2, 3], ['aL', ll, 4], ['aE', le, 2]]) linkGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
    BU.uLive.value = live && at.has(live) ? at.get(live)[1] : -1; };
  // The line from one note to another, in the direction you go: { a, b, at(t, into) }, or null when none is drawn between them.
  const wayOf = (one, two) => { const a = beadIds.indexOf(one), b = beadIds.indexOf(two); if (a < 0 || b < 0) return null; const way = ways.find(([x, y]) => (x === a && y === b) || (x === b && y === a)); if (!way) return null; const [x, , arc, p, q] = way; return x === a ? { a, b, parts: [p, q], at: arc } : { a, b, parts: [q, p], at: (t, into) => arc(1 - t, into) }; };
  // Lays the blast along these ways (each as wayOf gives it) and starts it.
  let lampWay = null, fan = null, fanOf = null;
  const blastOff = (list) => { const [at, b3, v3, p2] = ['position', 'aB', 'aV', 'aP'].map((name) => blastGeo.getAttribute(name)), P = new THREE.Vector3(), V = new THREE.Vector3(); let i = 0;
    for (const way of list.slice(0, MOST)) for (let k = 0; k < EACH; k++, i++) { const kind = k < 330 ? 0 : k < 370 ? 1 : k < 530 ? 2 : k < 570 ? 3 : 4, t = kind === 0 ? k / 329 : kind === 1 ? (k - 330) / 39 : kind === 2 ? Math.random() : kind - 3; way.at(t, P);
      V.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const x = P.clone().sub(heart).normalize(), up = V.dot(x); if (up > 0 && kind > 1) V.addScaledVector(x, -1.6 * up); /* what flies, flies in or along, never out of the head */
      at.setXYZ(i, P.x, P.y, P.z); b3.setXYZ(i, t, kind, Math.random()); v3.setXYZ(i, V.x, V.y, V.z); p2.setXY(i, ...way.parts); }
    for (const one of [at, b3, v3, p2]) one.needsUpdate = true; blastGeo.setDrawRange(0, i); BU.uGo.value = 0; BU.uGoK.value = 1; };
  // You go along this line. again: the same trip, its dots have new numbers since a note was saved.
  const tripOn = (way, again = false) => { BU.uGoE.value.set(way.a, way.b); if (!again) { fan = null; lampWay = way; fanOf = beadIds[way.b]; blastOff([way]); } };
  // The note you are at, however you came to it (scrolling, the mouse, a tap): when it is another one, light shoots out of it along all its
  // lines, so you see what it is tied to (Marcus, 26 Dec: "It's not in every view"). Called with every picture; quiet: only remember it.
  const landed = (k, quiet = false) => { const id = k < 0 ? null : beadIds[k] ?? null; if (id === fanOf) return; fanOf = id; if (id === null || quiet) return;
    const list = ways.filter(([a, b]) => a === k || b === k).map(([a, b]) => wayOf(id, beadIds[a === k ? b : a])).filter(Boolean); if (!list.length) return; BU.uGoE.value.set(-9, -9); lampWay = null; fan = { u: 0 }; blastOff(list); };

  // The cord: a soft tube with its two swellings (arms and legs), then a horse's tail of nerves.
  const spine = new THREE.CatmullRomCurve3(CORD.map(([y, z]) => new THREE.Vector3(0, y, z)));
  const NU = { ...U, uPal: { value: Array.from({ length: 16 }, () => new THREE.Color()) }, uLitG: { value: new Array(16).fill(0) }, uWave: { value: -1 }, uShow: { value: 0 }, uOver: { value: 0 }, uInk: { value: new THREE.Color(theme('--text', '#141413')) } };
  const tube = (() => { const p = [], n = [], u = [], ix = [], R = 14, L = 150, UP = 12, up = new THREE.CatmullRomCurve3(TOP.map(([y, z]) => new THREE.Vector3(0, y, z))), P = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3();
    for (let i = -UP; i <= L; i++) { const f = i / L; if (i < 0) { up.getPoint(-i / UP, P); up.getTangent(-i / UP, T).negate(); } else { spine.getPoint(f, P); spine.getTangent(f, T); } Y.crossVectors(T, X).normalize(); const y = P.y;
      const r = (0.0040 + 0.0017 * Math.exp(-(((y - 0.63) / 0.045) ** 2)) + 0.0016 * Math.exp(-(((y - 0.27) / 0.035) ** 2)) + 0.0042 * Math.exp(-(((y - 0.742) / 0.022) ** 2))) * Math.min(1, (1 - f) * 9 + 0.05);
      for (let k = 0; k <= R; k++) { const a = k / R * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); p.push(P.x + x * r * 1.25, P.y + Y.y * z * r, P.z + Y.z * z * r); n.push(x, Y.y * z, Y.z * z); u.push(f); } }
    for (let i = 0; i < L + UP; i++) for (let k = 0; k < R; k++) { const a = i * (R + 1) + k; ix.push(a, a + 1, a + R + 1, a + 1, a + R + 2, a + R + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(u, 1)); g.setIndex(ix); return g; })();
  const cord = new THREE.Mesh(tube, new THREE.ShaderMaterial({ uniforms: NU, transparent: true, side: THREE.DoubleSide,
    vertexShader: 'attribute float aT; varying vec3 vN; varying float vT; void main(){ vT = aT; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uCol[9]; uniform float uDark, uShow, uWave, uTime; uniform float uSel[9]; varying vec3 vN; varying float vT; ${NOISE} ${LIGHT}
      void main(){ vec3 n = normalize(vN); vec3 c = uCol[8]; float ring = 0.86 + 0.14 * smoothstep(0.0, 0.16, abs(fract(vT * 31.0) - 0.5)); ring *= 0.80 + 0.35 * h31(floor(vec3(vT * 900.0, n.x * 7.0, 1.0))); vec3 col = mix(c * bodyLight(n) * ring, c * (0.35 + 0.6 * max(n.z, 0.0)) * ring, uDark);
        float w = exp(-pow((vT - uWave) / 0.05, 2.0)) * step(0.0, uWave); float beat = uSel[8] * exp(-pow((fract(uTime * 0.35) * 1.3 - vT) / 0.045, 2.0));
        col += mix(vec3(0.35, 0.16, 0.08), vec3(1.3, 0.85, 0.6), uDark) * (w * 1.4 + beat); gl_FragColor = vec4(col * mix(1.0, mix(0.030, 0.20, uSel[8]), uDark), uShow * smoothstep(-0.08, 0.02, vT) * mix(1.0, 0.85, uDark));
        #include <colorspace_fragment>
      }` })); cord.renderOrder = 1; cord.frustumCulled = false;

  await rest();
  const PATH = 40, routes = [], lp = [], lt = [], lg = [], lr = [], V = (a) => new THREE.Vector3(...a);
  for (const [key, [y0, via]] of Object.entries(ROUTES)) { const g = groups.indexOf(key) + 1, verts = groupVerts(g); if (!verts.length) continue;
    for (const side of [1, -1]) { const mine = verts.filter((v) => v[0] * side > 0.008); if (!mine.length) continue;
      for (let s = 0; s < 11; s++) { const end = mine[(rnd() * mine.length) | 0], y = y0 + (rnd() - 0.5) * 0.05, f = Math.min(0.985, Math.max(0.02, (0.742 - y) / 0.537)), root = spine.getPoint(f), j = () => (rnd() - 0.5) * 0.012;
        const last = via.length ? via[via.length - 1] : [0.03, root.y - 0.005, root.z]; const pts = [root, V([side * 0.022, root.y - 0.012 + j() * 0.3, root.z - 0.004])];
        const down = key === 'traps' && end[1] < 0.64; if (down) for (const v of NECK) pts.push(V([side * (v[0] + j() * 0.5), v[1] + j() * 0.5, v[2] + j() * 0.5])); for (const v of via) pts.push(V([side * (v[0] + j()), v[1] + j(), v[2] + j()]));
        const low = key === 'calves' && end[1] < ANKLE[0][1] + 0.06; if (low) for (const v of ANKLE) if (v[1] > end[1] + 0.012) pts.push(V([side * (v[0] + j() * 0.4), v[1] + j() * 0.4, v[2] + j() * 0.4]));
        if (!low && !down) pts.push(V([(side * last[0] + end[0]) / 2 + j(), (last[1] + end[1]) / 2 + j(), (last[2] + end[2]) / 2 + j()]), V(end)); const path = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), N = 34, r = rnd(); routes.push([path, g]); let was = null;
        for (let i = 0; i <= N; i++) { const p = path.getPoint(i / N); if (was) { lp.push(was.x, was.y, was.z, p.x, p.y, p.z); lt.push((i - 1) / N, i / N); lg.push(g, g); lr.push(r, r); } was = p; } } } }
  const nerveGeo = new THREE.BufferGeometry(); for (const [name, arr, size] of [['position', lp, 3], ['aT', lt, 1], ['aG', lg, 1], ['aR', lr, 1]]) nerveGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
  const NV = `uniform vec3 uPal[16]; uniform float uLitG[16]; uniform float uTime, uShow, uDark, uWave, uAnyLit; uniform float uSel[9]; attribute float aT, aG, aR; varying vec4 vC;
    float beat(int g){ float at = fract(uTime * 0.32 + aR * 0.18) * 1.5 - 0.25; return exp(-pow((aT - at) / 0.055, 2.0)) * max(uLitG[g], uSel[8] * 0.55 * (1.0 - uAnyLit)); }`;
  NU.uAnyLit = { value: 0 };
  const nerves = new THREE.LineSegments(nerveGeo, new THREE.ShaderMaterial({ uniforms: NU, transparent: true, depthWrite: false,
    vertexShader: `${NV} uniform vec3 uCol[9]; uniform float uOver; /* over the solid muscles, which have the same colour: lighter and clearer */ void main(){ int g = int(aG + 0.5); float on = mix(0.42 + 0.3 * uSel[8], uLitG[g], uAnyLit * 0.9), b = beat(g); vec3 c = mix(uPal[g] * 0.8, mix(uPal[g], vec3(1.0, 0.9, 0.8), 0.15) * 1.15, uDark); c = mix(c, vec3(1.0, 0.97, 0.92), 0.8 * uOver);
      vC = vec4(c + b * mix(vec3(0.0), vec3(0.8, 0.6, 0.45), uDark), uShow * mix(1.0, mix(0.16, 0.62, uOver), uDark) * clamp(on * (1.0 - 0.45 * aT) + b, 0.0, 1.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec4 vC; void main(){ if (vC.a < 0.01) discard; gl_FragColor = vC;
        #include <colorspace_fragment>
      }` })); nerves.renderOrder = 2; nerves.frustumCulled = false;
  const sparks = new THREE.Points(nerveGeo, new THREE.ShaderMaterial({ uniforms: NU, transparent: true, depthWrite: false,
    vertexShader: `${NV} uniform float uPx; void main(){ int g = int(aG + 0.5); float b = beat(g); vC = vec4(mix(uPal[g], mix(uPal[g], vec3(1.0, 0.95, 0.88), 0.6), uDark), uShow * b); gl_PointSize = b < 0.05 ? 0.0 : clamp(uPx * 0.0058 * b, 1.5, 12.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vC.a * smoothstep(1.0, 0.2, r); if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a);
        #include <colorspace_fragment>
      }` })); sparks.renderOrder = 3; sparks.frustumCulled = false;

  // At night the cord and its nerves are dust too, always moving outwards from the brain: thought on its way to the body.
  // Inside the brain it runs along the tracts between the parts, from one part's colour into the other's.
  const TR = 190, tracts = []; for (let i = 0; i < TR; i++) { const one = (rnd() * nv) | 0; let two = (rnd() * nv) | 0; for (let k = 0; k < 12 && (sec[two] === sec[one] || sec[two] === 8 || (rnd() < 0.85 && pos[two * 3] * pos[one * 3] < 0)); k++) two = (rnd() * nv) | 0; if (sec[one] === 8 || sec[two] === 8) continue;
    const A = V([pos[one * 3], pos[one * 3 + 1], pos[one * 3 + 2]]), B = V([pos[two * 3], pos[two * 3 + 1], pos[two * 3 + 2]]), core = V([(A.x + B.x) * 0.25, 0.800 + (rnd() - 0.5) * 0.03, -0.008 + (rnd() - 0.5) * 0.04]); tracts.push([new THREE.QuadraticBezierCurve3(A, core, B), 20 + sec[one] * 16 + sec[two]]); }
  await rest();
  const NR = routes.length; routes.push(...tracts);
  const source = []; for (let i = 0; i < G && source.length < 6000; i++) if (gs[i] % 16 === 6) source.push(i); /* each stream comes out of a grain of the cerebellum, gathers in the middle and goes down */
  const CR = 60; for (let i = 0; i < CR; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (i % 3 ? 0.0068 : 0.0145); const down = (f) => { const p = spine.getPoint(f), w = 1 + 0.35 * Math.sin(f * 60 + a), thin = Math.min(1, (1 - f) * 6 + 0.1); return p.set(p.x + Math.cos(a) * d * w * thin * 1.3, p.y, p.z + Math.sin(a) * d * w * thin); };
    const g = source[Math.floor((i + 0.5) / CR * source.length)] * 3, S = V([gp[g], gp[g + 1], gp[g + 2]]), end = down(0), next = down(0.02), root = new THREE.CubicBezierCurve3(S, V([S.x * 0.6, S.y * 0.6 + 0.3, S.z * 0.6 - 0.0125]), end.clone().multiplyScalar(1.8).addScaledVector(next, -0.8), end);
    routes.push([{ getPoint: (f) => (f < ROOT ? root.getPoint(f / ROOT) : down((f - ROOT) / (1 - ROOT))) }, 0]); }
  const tex = new Float32Array(PATH * routes.length * 4); routes.forEach(([path, g], k) => { for (let i = 0; i < PATH; i++) { const p = path.getPoint(i / (PATH - 1)); tex.set([p.x, p.y, p.z, g], (k * PATH + i) * 4); } });
  const pathTex = new THREE.DataTexture(tex, PATH, routes.length, THREE.RGBAFormat, THREE.FloatType); pathTex.needsUpdate = true; NU.uPath = { value: pathTex }; NU.uDpr = U.uDpr;
  await rest();
  /* one grain in twelve is there for the stretch in the cerebellum, from its own numbers, so all the others stay as they were */
  let other = 11; const F = 48000, fk = new Float32Array(F * 3), ft = new Float32Array(F), fr = new Float32Array(F); for (let i = 0; i < F; i++) { const more = i % 12 === 11; if (more) [seed, other] = [other, seed]; const kind = more ? 0 : rnd(), k = kind < 0.46 ? routes.length - CR + ((rnd() * CR) | 0) : kind < 0.76 ? NR + ((rnd() * tracts.length) | 0) : (rnd() * NR) | 0; fk[i * 3] = k; fk[i * 3 + 1] = rnd() - 0.5; fk[i * 3 + 2] = rnd() - 0.5; ft[i] = rnd(); fr[i] = rnd(); if (more) [seed, other] = [other, seed]; }
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(fk, 3)); flowGeo.setAttribute('aT', new THREE.BufferAttribute(ft, 1)); flowGeo.setAttribute('aR', new THREE.BufferAttribute(fr, 1));
  const flow = new THREE.Points(flowGeo, new THREE.ShaderMaterial({ uniforms: NU, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${PARIS} ${CLEAR} uniform float uParis[9]; uniform sampler2D uPath; uniform vec3 uPal[16], uCol[9]; uniform float uLitG[16], uSel[9]; uniform float uTime, uShow, uDark, uAnyLit, uPx, uDpr, uAny, uWave, uNear, uSeen; attribute float aT, aR; varying vec4 vC;
      void main(){ int k = int(position.x + 0.5); float r2 = fract(aR * 53.3), t = fract(aT + uTime * (0.012 + 0.022 * r2) * (k >= ${routes.length - CR} ? ${1 - ROOT} : 1.0)), f = t * ${PATH - 1}.0; int i = int(f); vec4 a = texelFetch(uPath, ivec2(i, k), 0), b = texelFetch(uPath, ivec2(min(i + 1, ${PATH - 1}), k), 0); int g = int(a.w + 0.5); bool cord = g == 0;
        vec3 p = mix(a.xyz, b.xyz, f - float(i)); float off = cord ? 0.0008 : 0.0022 + 0.004 * t; p += vec3(position.y, position.z, fract(aR * 17.0) - 0.5) * off;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        bool tract = g >= 20; int sA = tract ? (g - 20) / 16 : 0, sB = tract ? (g - 20) - sA * 16 : 0; if (tract) g = 0;
        float mine = tract ? max(uSel[sA], uSel[sB]) : 0.0, lit = tract ? mix(1.0, 0.10 + 1.5 * mine, uAny) : cord ? 1.0 : mix(0.42 + 0.45 * uSel[8], uLitG[g] * 1.5 + 0.10, uAnyLit), spark = step(0.985, r2);
        float q = cord ? (t - ${ROOT}) / ${1 - ROOT} : t, pulse = exp(-pow((q - fract(uTime * 0.16) * 1.5 + 0.25) / 0.09, 2.0)), w = cord ? exp(-pow((q - uWave) / 0.05, 2.0)) * step(0.0, uWave) : 0.0;
        /* what flows down the cord has the colours of the parts it comes from; with Movement open it is all Movement's; it leaves the cerebellum in its green */
        vec3 from = mix(uCol[int(fract(aR * 13.7) * 7.99)], uCol[6], max(max(max(uSel[8], uParis[6]), uAnyLit), cord ? 1.0 - smoothstep(0.0, 0.10, q) : 0.0));
        vec3 c = tract ? mix(uCol[sA], uCol[sB], t) : cord ? mix(from, vec3(1.0, 0.97, 0.92), mix(0.8 * smoothstep(-0.03, 0.06, q), 0.02 + 0.30 * spark, uDark)) : mix(uCol[6], uPal[g] * 1.15, smoothstep(0.04, 0.45, t)); c = mix(c, vec3(1.0), 0.10 * pulse * uDark);
        float al = mix(0.8, 1.0, uDark) * (tract ? 1.0 : uShow) * lit * (tract ? 0.55 * step(0.93, r2) : cord ? (0.10 + 0.42 * r2 * r2) * mix(1.0, 0.35 + 0.9 * max(uSel[8], uParis[6]), uAny) : (0.28 + 0.60 * r2 * r2) * (1.0 - 0.55 * t)) * (0.7 + 0.9 * pulse) + spark * 0.45 * (tract ? 0.6 : uShow) * lit + w * 1.2;
        al *= mix(0.40, 1.0, uNear) * uSeen * airy(gl_Position, r2); al *= smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.9, t) * (cord ? mix(0.42, 1.0, smoothstep(-0.12, 0.05, q)) : 1.0); /* they stand closer where they gather */ float glint = cord ? paris(aR, uParis[6], uTime) * uShow : 0.0; al += 1.2 * glint; c = mix(c, mix(c, vec3(1.0, 0.985, 0.96), uDark), min(1.0, 1.6 * glint)); vC = vec4(c, min(al, 1.2)); gl_PointSize = al < 0.01 ? 0.0 : clamp(uPx * (0.00045 + 0.00060 * r2 * r2 + 0.0006 * spark) + uDpr * glint * (1.6 + 2.4 * r2), uDpr * 1.1, 9.0); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.35, r) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb * mix(1.0, a, uDark), 1.0);
        #include <colorspace_fragment>
        a = min(a, 1.0) * (1.0 - uDark); gl_FragColor = vec4(gl_FragColor.rgb * mix(a, 1.0, uDark), a);
      }` })); flow.renderOrder = 3; flow.frustumCulled = false;

  // The head at night: the same dust, thin, gathered where the outline turns away from you. By day the body's own ink
  // outline draws it.
  const HEAD_DUST = 30000, skullGeo = new THREE.BufferGeometry(); let skullOf = null;
  const setHead = (body) => { if (skullOf === body || !body.getAttribute?.('aHead')) return; skullOf = body; const hp = body.getAttribute('position'), hn = body.getAttribute('normal'), hh = body.getAttribute('aHead'), ix = body.index, n3 = (ix ? ix.count : hp.count) / 3, at = (i) => (ix ? ix.getX(i) : i), tri = [], cum = []; const edges = new Map(), spot = new Map(), keyOf = (i) => { const k3 = (Math.round(hp.getX(i) * 4e3) + 2048) * 67108864 + (Math.round(hp.getY(i) * 4e3) + 4096) * 8192 + Math.round(hp.getZ(i) * 4e3) + 4096; let id = spot.get(k3); if (id === undefined) spot.set(k3, id = spot.size); return id; };
    let sum = 0; const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], x = new THREE.Vector3(), y = new THREE.Vector3();
    for (let i = 0; i < n3; i++) { const id = [at(i * 3), at(i * 3 + 1), at(i * 3 + 2)]; if (hh.getX(id[0]) < 0.5) continue; id.forEach((q, k) => v[k].fromBufferAttribute(hp, q)); if ((v[0].y + v[1].y + v[2].y) / 3 < 0.66) continue; sum += x.subVectors(v[1], v[0]).cross(y.subVectors(v[2], v[0])).length(); tri.push(id); cum.push(sum);
      const ks = id.map(keyOf); for (let e2 = 0; e2 < 3; e2++) { const ka = ks[e2], kb = ks[(e2 + 1) % 3], k2 = ka < kb ? ka * 65536 + kb : kb * 65536 + ka; edges.set(k2, edges.has(k2) ? null : id[e2]); } }
    const rimAt = [...edges.values()].filter((q, i) => q !== null && hp.getY(q) < 0.77 && i % 2 === 0).map((q) => [hp.getX(q), hp.getY(q), hp.getZ(q)]); /* where the head ends at the neck: the dust thins out before it, so no cut line shows */
    const N = HEAD_DUST, p = new Float32Array(N * 3), n = new Float32Array(N * 3), a = new Float32Array(N), f4 = new Float32Array(N).fill(1); let k = 0;
    const turn = shuffle(N); for (let i0 = 0; i0 < N; i0++) { const i = turn[i0], want = (i0 + rnd()) / N * sum; while (k < tri.length - 1 && cum[k] < want) k++; let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const [A1, B1, C1] = tri[k]; for (let q = 0; q < 3; q++) { const g3 = (at2) => at2.getComponent(A1, q) + (at2.getComponent(B1, q) - at2.getComponent(A1, q)) * u + (at2.getComponent(C1, q) - at2.getComponent(A1, q)) * w; p[i * 3 + q] = g3(hp); n[i * 3 + q] = g3(hn); } a[i] = rnd(); if (p[i * 3 + 1] < 0.79) { let near = 1; for (const [x3, y3, z3] of rimAt) near = Math.min(near, (p[i * 3] - x3) ** 2 + (p[i * 3 + 1] - y3) ** 2 + (p[i * 3 + 2] - z3) ** 2); f4[i] = Math.min(1, Math.max(0, (Math.sqrt(near) - 0.004) / 0.03)); } }
    skullGeo.setAttribute('aF', new THREE.BufferAttribute(f4, 1)); skullGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); skullGeo.setAttribute('normal', new THREE.BufferAttribute(n, 3)); skullGeo.setAttribute('aR', new THREE.BufferAttribute(a, 1)); };
  const glass = new THREE.Points(skullGeo, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `uniform float uDark, uPx, uTime, uDpr, uFine, uNear, uSeen; attribute float aR, aF; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal); float side = max(0.0, 1.0 - abs(n.z)), r2 = fract(aR * 71.3), front = step(0.0, n.z);
        vA = uSeen * uDark * mix(0.55, 1.0, uFine) * mix(0.07, 1.0, uNear) * (0.02 + 0.08 * pow(side, 2.0) + 0.46 * pow(side, 7.0)) * (0.35 + 0.65 * r2) * mix(0.25, 1.0, front) * smoothstep(0.66, 0.70, position.y) * aF * (0.85 + 0.15 * sin(uTime + aR * 50.0)); gl_PointSize = vA < 0.012 ? 0.0 : clamp(uPx * (0.0005 + 0.0004 * r2), uDpr * 1.0, 5.0); }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vA * smoothstep(1.0, 0.4, r); if (a < 0.005) discard; gl_FragColor = vec4(vec3(0.90, 0.93, 1.0) * a, 0.0);
        #include <colorspace_fragment>
      }` })); glass.renderOrder = 6; glass.frustumCulled = false;

  // The shape of every part, for its outline: its own piece of the surface, and the cord with Movement. Where two parts meet the triangles
  // are ragged, seen from inside most of all, so how much a point belongs to its part (aIn) runs softly over the border and the edge lies
  // where that is half.
  await rest();
  const PARTS = 8, PASSES = 5, own = new Float32Array(nv * PARTS), near = new Uint16Array(nv), close = new Uint8Array(nv), lies = new Uint8Array(nv).fill(PARTS);
  { /* A point is its part's only where the part has dust within 3 mm: round every part lies an empty strip, and the walls inside that nobody sees have none (tools/brain-dots.cjs) */
    const CELL = 0.003, WIDE = 128, room = (x, y, z) => ((Math.floor(x / CELL) & 127) * WIDE + (Math.floor(y / CELL) & 127)) * WIDE + (Math.floor(z / CELL) & 127), first = new Int32Array(WIDE ** 3).fill(-1), next = new Int32Array(G);
    for (let g = 0; g < G; g++) { const k = room(gp[g * 3], gp[g * 3 + 1], gp[g * 3 + 2]); next[g] = first[k]; first[k] = g; } await rest();
    const dusty = (i) => { const [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (let g = first[room(x + a * CELL, y + b * CELL, z + c * CELL)]; g >= 0; g = next[g]) if ((gs[g] & 15) === sec[i] && (gp[g * 3] - x) ** 2 + (gp[g * 3 + 1] - y) ** 2 + (gp[g * 3 + 2] - z) ** 2 < CELL * CELL) return true; return false; };
    for (let i = 0; i < nv; i++) { if (sec[i] < PARTS && dusty(i)) own[i * PARTS + (lies[i] = sec[i])] = 1; if (i % 9000 === 8999) await rest(); } }
  const border = []; { /* only the triangles close to a border are worked on, the rest is wholly its own */ for (let i = 0; i < ni; i += 3) if (lies[idx[i]] !== lies[idx[i + 1]] || lies[idx[i]] !== lies[idx[i + 2]]) close[idx[i]] = close[idx[i + 1]] = close[idx[i + 2]] = 1;
    for (let ring = 2; ring <= PASSES; ring++) for (let i = 0; i < ni; i += 3) { const a = close[idx[i]], b = close[idx[i + 1]], c2 = close[idx[i + 2]]; if ((a && a < ring) || (b && b < ring) || (c2 && c2 < ring)) for (let q = 0; q < 3; q++) close[idx[i + q]] ||= ring; }
    for (let i = 0; i < ni; i += 3) if (close[idx[i]] || close[idx[i + 1]] || close[idx[i + 2]]) { border.push(i); for (let q = 0; q < 3; q++) near[idx[i + q]] += 2; } }
  await rest(); const sum = new Float32Array(own.length);
  for (let pass = 0; pass < PASSES; pass++) { sum.fill(0); for (const i of border) for (let q = 0; q < 3; q++) { const to = idx[i + q] * PARTS, one = idx[i + (q + 1) % 3] * PARTS, two = idx[i + (q + 2) % 3] * PARTS; for (let k = 0; k < PARTS; k++) sum[to + k] += own[one + k] + own[two + k]; }
    for (let i = 0; i < nv; i++) if (close[i]) for (let k = 0; k < PARTS; k++) own[i * PARTS + k] = 0.4 * own[i * PARTS + k] + 0.6 * sum[i * PARTS + k] / near[i]; await rest(); }
  const rimPieces = SECTIONS.slice(0, PARTS).map((_, part) => { const mine = [], much = new Uint8Array(nv); for (let i = 0; i < nv; i++) much[i] = Math.round(255 * own[i * PARTS + part]); for (let i = 0; i < ni; i += 3) if (Math.max(much[idx[i]], much[idx[i + 1]], much[idx[i + 2]]) > 127) mine.push(idx[i], idx[i + 1], idx[i + 2]);
    const shape = new THREE.BufferGeometry(); shape.setAttribute('position', geo.getAttribute('position')); shape.setAttribute('aIn', new THREE.BufferAttribute(much, 1, true)); shape.setIndex(new THREE.BufferAttribute(new Uint16Array(mine), 1)); return [part, shape]; });
  tube.setAttribute('aIn', new THREE.BufferAttribute(new Uint8Array(tube.getAttribute('position').count).fill(255), 1, true)); tube.computeBoundingBox();
  /* the box round only its own points: the list of points is shared by all of them */
  for (const [, shape] of rimPieces) { const box = new THREE.Box3(), at = shape.getAttribute('position'), spot = new THREE.Vector3(); for (const i of shape.index.array) box.expandByPoint(spot.fromBufferAttribute(at, i)); shape.boundingBox = box; await rest(); }
  rimPieces.push([6, tube]); const rim = makeRim(THREE, { pieces: rimPieces, clear });
  const parts = [mesh, grain, beads, cord, nerves, sparks, glass, haze, flow, links, blast];
  /* how many grains: as many as the size on screen can show (share 0 to 1) */
  dots.computeBoundingBox(); { const { min, max } = dots.boundingBox; U.uStem.value.set((min.x + max.x) / 2, min.y, (min.z + max.z) / 2, Math.hypot(max.y - min.y, (max.z - min.z) / 2)); }
  let wakeAt = -9; const wake = () => { wakeAt = performance.now() / 1000; };
  const crowd = (share) => { U.uWake.value = Math.min(9, (performance.now() / 1000 - wakeAt) / 1.5); const css = U.uPx.value / U.uDpr.value; /* how many CSS pixels a metre is */ U.uGrain.value = Math.max(0.72, Math.min(1.7, 0.45 + css / 3200)); dots.setDrawRange(0, Math.round(G * Math.max(0.12, Math.min(1, (css / 1450) ** 2)))); /* the same fine grain at any size, and fewer of them on a small brain */ skullGeo.setDrawRange(0, Math.round(HEAD_DUST * Math.max(0.4, share))); flowGeo.setDrawRange(0, Math.round(F * share)); };
  // Which parts have something in them (0 or 1 each). One that gets its first note lights up in front of you; the first time it is just so.
  let fullTo = null, fullAt = 0; const setFull = (list) => { const first = !fullTo; fullTo = [...list, 1]; if (first) U.uFull.value = [...fullTo]; }, fullStep = (now) => { const k = 1 - Math.exp(-Math.min(60, Math.max(0, now - fullAt)) / 450); fullAt = now; if (fullTo) fullTo.forEach((to, i) => { U.uFull.value[i] += (to - U.uFull.value[i]) * k; }); };
  const faceOf = (part, angle) => { const { face, both } = SECTIONS[part] || SECTIONS[0], off = (a) => Math.abs(Math.atan2(Math.sin(a - angle), Math.cos(a - angle))); return both && off(-face) < off(face) ? -face : face; };
  /* going: the light is on. After that it ebbs away in under half a second; true as long as there is some */
  const FAN = 900, EBB = 640; /* ms */
  const tripLight = (ms, going) => { const k = BU.uGoK; if (fan && !going) { fan.u = Math.min(1, fan.u + Math.min(ms, 50) / FAN); BU.uGo.value = 1 - (1 - fan.u) ** 2; if (fan.u >= 1) fan = null; going = true; }
    if (going) k.value = 1; else if (k.value > 0) { k.value = Math.max(0, k.value - ms / EBB); if (!k.value) { BU.uGoE.value.set(-9, -9); lampWay = null; blastGeo.setDrawRange(0, 0); } }
    const { value: L } = U.uLamp; if (lampWay && k.value > 0) { lampWay.at(BU.uGo.value, lampSpot); L.set(lampSpot.x, lampSpot.y, lampSpot.z, k.value * k.value); } else L.w = 0; blast.visible = k.value > 0; return k.value > 0; }, lampSpot = new THREE.Vector3();
  /* The cord and every nerve along a body that stands another way (a lift, lift3d.js). bend(name, to) works out once where each point goes, a little
     at a time; bent(name) puts them there, bent('') back as they were. */
  let isBent = ''; const bends = {}, straight = []; const bend = async (name, to) => { const mine = []; for (const [array, size, done] of [[cord.geometry.getAttribute('position').array, 3, () => { cord.geometry.getAttribute('position').needsUpdate = true; }], [nerveGeo.getAttribute('position').array, 3, () => { nerveGeo.getAttribute('position').needsUpdate = true; }], [tex, 4, () => { pathTex.needsUpdate = true; }]]) { const here = straight[mine.length] ||= array.slice(), there = here.slice(); let at = performance.now();
      for (let i = 0; i < here.length; i += size) { const p = to(here[i], here[i + 1], here[i + 2]); there[i] = p[0]; there[i + 1] = p[1]; there[i + 2] = p[2]; if (i % (size * 64) === 0 && performance.now() - at > 5) { await rest(); at = performance.now(); } } mine.push({ array, here, there, done }); } bends[name] = mine; };
  const bent = (name) => { const list = bends[name || isBent]; if (name !== isBent && list) { isBent = name; for (const one of list) { one.array.set(name ? one.there : one.here); one.done(); } } return name === isBent; };
  return { bend, bent, clear, rim, rimPieces, tripLight, tripOn, landed, blast, faceOf, setFull, fullStep, parts, mesh, grain, beads, links, cord, nerves, sparks, glass, haze, flow, BU, beadIds: () => beadIds, setHead, crowd, wake, U, NU, centre, setNotes, wayOf, recolour, tone(dark) { for (let i = 0; i < 9; i++) col[i].copy(day[i]).lerp(night[i], dark); },
    dispose() { for (const p of parts) { p.material.dispose(); p.geometry.dispose(); } pathTex.dispose(); rim.dispose(); clear.dispose(); for (const [, shape] of rimPieces) shape.dispose(); } };
}

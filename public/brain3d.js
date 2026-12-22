// The brain, the spinal cord and the nerves inside Exodia's 3D body. body3d.js loads this only when the app asks for a
// brain; it is drawn with the body's own camera, spin and light, so the two are one figure.
//
// Seven places, each the colour of its kind of note (theme.css names, never a hex here). SECTIONS says which part of a
// real brain holds which notes and why. Training has the cerebellum and the cord: its nerves run to the muscles, in the muscles' own
// level colours.
//
// Model: BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan. Thinned out, folds shaded and
// placed in Exodia's figure (models/brain.bin). The cord and nerves are drawn here in code.

export const SECTIONS = [
  { id: 'work', name: 'Projects', latin: 'Prefrontal cortex', why: 'Plans what comes next', color: '--clay', face: 0.55 },
  { id: 'todo', name: 'To do', latin: 'Motor cortex', why: 'Turns a plan into action', color: '--exodiaInk', face: 1.2 },
  { id: 'ideas', name: 'Ideas', latin: 'Parietal lobe', why: 'Puts things together', color: '--avatar2', face: 2.0 },
  { id: 'finds', name: 'Finds', latin: 'Occipital lobe', why: 'What you saw and want again', color: '--exodiaBlue', face: 2.5 },
  { id: 'people', name: 'People', latin: 'Temporal lobe', why: 'Knows faces, names and voices', color: '--avatar6', face: 1.5 },
  { id: 'thoughts', name: 'Thoughts', latin: 'Limbic system', why: 'Feelings, deep inside', color: '--levelIntermediate', face: 1.3 },
  { id: 'training', name: 'Training', latin: 'Cerebellum and spinal cord', why: 'Remembers a movement and carries it to the muscles', color: '--avatar4', face: 2.6 },
  { id: 'cord', name: 'Training', latin: 'Spinal cord', why: '', color: '--avatar4', face: 2.6 }, // the same place as Training: picked together
];
const CORD = [[0.735, -0.0255], [0.70, -0.029], [0.66, -0.0305], [0.62, -0.036], [0.56, -0.060], [0.50, -0.073], [0.44, -0.073], [0.38, -0.064], [0.32, -0.049], [0.26, -0.031], [0.205, -0.023]];
export const BRAIN_AT = { x: 0, y: 0.815, z: -0.008, long: 0.19, high: 0.146 };
const CLOUD = { x: 0, y: 0.814, z: -0.0155, wide: 0.078, up: 0.0835, long: 0.1005 }; // the middle of the cloud and how far it reaches: just inside the head
// The way a nerve takes from the cord to its muscles: where it leaves the cord, then the joints it passes (right side).
const A = [0.075, 0.605, -0.03], B = [0.165, 0.555, -0.035], C = [0.232, 0.285, -0.035], H = [0.045, 0.06, -0.055];
const ROUTES = { traps: [0.69, []], shoulders: [0.65, [A, [0.16, 0.575, -0.03]]], rearDelts: [0.645, [A, [0.15, 0.55, -0.075]]], chest: [0.63, [A, [0.12, 0.54, 0.02]]], biceps: [0.635, [A, B, [0.2, 0.44, -0.012]]], triceps: [0.62, [A, B, [0.205, 0.42, -0.07]]], forearms: [0.61, [A, B, C]],
  upperBack: [0.56, [[0.05, 0.545, -0.095]]], abs: [0.42, [[0.09, 0.39, -0.075], [0.135, 0.31, 0.02]]], lowerBack: [0.33, [[0.03, 0.27, -0.06]]], glutes: [0.215, [[0.02, 0.12, -0.05], H]], quads: [0.24, [[0.03, 0.15, -0.03], [0.085, 0.03, 0.01], [0.105, -0.1, 0.02]]], adductors: [0.23, [[0.03, 0.14, -0.03], [0.06, 0.0, 0.01]]], hamstrings: [0.21, [[0.015, 0.12, -0.045], H, [0.085, -0.08, -0.06]]], calves: [0.205, [[0.015, 0.12, -0.045], H, [0.085, -0.1, -0.06], [0.09, -0.42, -0.055]]] };

const NOISE = `float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`;
// Where the brain is hot: soft clouds, a few centimetres wide, that drift slowly through it (about 0 to 1).
const HOT = `float hot(vec3 p, float t){ p *= 34.0; float a = sin(p.x * 1.0 + 1.7 * sin(p.y * 0.7 + t * 0.21)) + sin(p.y * 1.2 + 1.3 * sin(p.z * 0.8 - t * 0.17)) + sin(p.z * 1.1 + 1.5 * sin(p.x * 0.9 + t * 0.13)); return smoothstep(-0.9, 1.9, a); }`;
// The body's own light (body3d.js: a hemisphere and one sun), so the brain sits in the same room.
const LIGHT = `vec3 bodyLight(vec3 n){ return mix(vec3(0.68, 0.64, 0.54), vec3(1.0), n.y * 0.5 + 0.5) * 0.70 + 0.35 * max(dot(n, normalize(vec3(2.0, 3.0, 4.0))), 0.0); }`;

// Lets the page draw and answer the finger between two pieces of setup.
const rest = () => new Promise((done) => setTimeout(done, 0));

export async function makeBrain(THREE, { groups, theme, groupVerts }) {
  const buf = await fetch('/models/brain.bin').then((r) => { if (!r.ok) throw new Error('brain ' + r.status); return r.arrayBuffer(); });
  const dv = new DataView(buf), nv = dv.getUint32(4, true), ni = dv.getUint32(8, true), c = [12, 16, 20].map((o) => dv.getFloat32(o, true)), e = dv.getFloat32(24, true);
  let o = 28; const q = new Int16Array(buf.slice(o, o += nv * 6)), idx = new Uint16Array(buf.slice(o, o += ni * 2)), n8 = new Int8Array(buf.slice(o, o += nv * 3)), sec = new Uint8Array(buf.slice(o, o += nv)), ao8 = new Uint8Array(buf.slice(o, o += nv));
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), aO = new Float32Array(nv);
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q[i * 3 + k] / 32767 * e + c[k]; nor[i * 3 + k] = n8[i * 3 + k] / 127; } aO[i] = ao8[i] / 255; }
  let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

  // The brain as a cloud: rounder than a real one and as large as the head has room for. Every point keeps its direction from
  // the middle and its part; how far out it sits is measured against the brain's own outline there, so no fold is left.
  // The dots of notes sit on the same points as always, so each keeps its place.
  const [HU, HV] = [24, 12], reach = new Float32Array(HU * HV), polar = (x, y, z) => [(Math.atan2(x, z) / Math.PI * 0.5 + 0.5) * HU, Math.acos(Math.max(-1, Math.min(1, y))) / Math.PI * HV];
  const from = (i) => [pos[i * 3] - CLOUD.x, pos[i * 3 + 1] - CLOUD.y, pos[i * 3 + 2] - CLOUD.z];
  for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const [x, y, z] = from(i), r = Math.hypot(x, y, z) || 1, [u, v] = polar(x / r, y / r, z / r), k = Math.min(HV - 1, v | 0) * HU + (u | 0) % HU; if (r > reach[k]) reach[k] = r; }
  for (let round = 0; round < 3; round++) { const was = reach.slice(); for (let v = 0; v < HV; v++) for (let u = 0; u < HU; u++) { let sum = 0, n = 0; for (let dv2 = -1; dv2 <= 1; dv2++) for (let du = -1; du <= 1; du++) { const v2 = v + dv2, r = v2 < 0 || v2 >= HV ? 0 : was[v2 * HU + (u + du + HU) % HU]; if (r) { sum += r; n++; } } reach[v * HU + u] = n ? sum / n : 0.07; } }
  const reachAt = (u, v) => { const u0 = Math.floor(u - 0.5), v0 = Math.floor(v - 0.5), fu = u - 0.5 - u0, fv = v - 0.5 - v0, at = (a2, b2) => reach[Math.max(0, Math.min(HV - 1, b2)) * HU + (a2 + HU) % HU]; return (at(u0, v0) * (1 - fu) + at(u0 + 1, v0) * fu) * (1 - fv) + (at(u0, v0 + 1) * (1 - fu) + at(u0 + 1, v0 + 1) * fu) * fv; };
  // How far the cloud reaches in a direction: an egg, flat underneath in front, where the face is.
  const egg = (x, y, z) => { const down = y < 0 ? 0.080 - 0.030 * Math.max(0, Math.min(1, z * 1.4 + 0.3)) : CLOUD.up; return 1 / Math.hypot(x / CLOUD.wide, y / down, z / CLOUD.long); };
  for (let i = 0; i < nv; i++) { if (sec[i] === 7) continue; const [x, y, z] = from(i), r = Math.hypot(x, y, z) || 1, d = [x / r, y / r, z / r], far = egg(...d) * (1 - 0.6 * Math.max(0, 1 - r / reachAt(...polar(...d)))); pos[i * 3] = CLOUD.x + d[0] * far; pos[i * 3 + 1] = CLOUD.y + d[1] * far; pos[i * 3 + 2] = CLOUD.z + d[2] * far; const n = Math.hypot(d[0] / CLOUD.wide, d[1] / CLOUD.up, d[2] / CLOUD.long); nor[i * 3] = d[0] / CLOUD.wide / n; nor[i * 3 + 1] = d[1] / CLOUD.up / n; nor[i * 3 + 2] = d[2] / CLOUD.long / n; }
  await rest();
  const sum3 = SECTIONS.map(() => [0, 0, 0, 0]); for (let i = 0; i < nv; i++) { const m = sum3[sec[i]]; m[0] += Math.abs(pos[i * 3]); m[1] += pos[i * 3 + 1]; m[2] += pos[i * 3 + 2]; m[3]++; }
  const centre = sum3.map((m) => new THREE.Vector3(m[0], m[1], m[2]).divideScalar(m[3] || 1));
  centre[7].set(0, 0.45, -0.07);

  // Never drawn: what a finger meets when it lands on the brain.
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.userData.sec = sec;
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); mesh.visible = false;

  const col = SECTIONS.map((s) => new THREE.Color(theme(s.color, '#C96442')));
  const U = { uCol: { value: col }, uOn: { value: new Array(8).fill(1) }, uSel: { value: new Array(8).fill(0) }, uAny: { value: 0 }, uDark: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 }, uFine: { value: 0 }, uNear: { value: 1 }, uDeep: { value: 0 }, uDpr: { value: 1 }, uHit: { value: new Array(8).fill(0) }, uBg: { value: new THREE.Color(theme('--bg', '#FAF9F5')) } };
  // Day and night colours: at night each part is a light, so its colour is lifted until it glows on black.
  const day = SECTIONS.map(() => new THREE.Color()), night = SECTIONS.map(() => new THREE.Color()), hsl = {};
  const recolour = () => SECTIONS.forEach((part, i) => { day[i].set(theme(part.color, '#C96442')); day[i].getHSL(hsl, THREE.SRGBColorSpace); const pale = hsl.l > 0.72; if (pale) night[i].setHSL((hsl.h + 0.97) % 1, Math.min(1, hsl.s * 1.05), 0.80, THREE.SRGBColorSpace); else night[i].setHSL(hsl.h, Math.min(0.86, hsl.s * 1.25 + 0.12), Math.min(0.84, 0.5 + (hsl.l - 0.35) * 0.76), THREE.SRGBColorSpace); }); /* a pale colour stays light, never brown; the others get clean and bright; dark blue stays the darkest */
  recolour();
  const GLOW = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const FADE = `uniform vec3 uCol[8]; uniform float uAny; uniform float uDark; uniform float uHit[8];`;

  // The dust. Every point of light belongs to a part and has its colour; a few near a border are their neighbour's, so the
  // parts run into each other. It fills the whole cloud, thickest near the surface, and is loose at the edge.
  await rest();
  const nt = ni / 3, area = new Float32Array(nt); let total = 0;
  for (let t = 0; t < nt; t++) { const [a, b, d] = [idx[t * 3] * 3, idx[t * 3 + 1] * 3, idx[t * 3 + 2] * 3], u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[d + k] - pos[a + k]), s = sec[a / 3];
    area[t] = total += s === 7 ? 0 : Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); }
  const G = 96000, gp = new Float32Array(G * 3), gr = new Float32Array(G), shuffle = (n) => { const o2 = new Uint32Array(n).map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, was = o2[i]; o2[i] = o2[j]; o2[j] = was; } return o2; }, order = shuffle(G); let t = 0; /* in random order, so a small brain can draw only the first part of them */
  for (let k0 = 0; k0 < G; k0++) { if (!(k0 & 8191)) await rest(); const i = order[k0], want = (k0 + rnd()) / G * total; while (t < nt - 1 && area[t] < want) t++; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [a, b, d] = [idx[t * 3] * 3, idx[t * 3 + 1] * 3, idx[t * 3 + 2] * 3], s = sec[a / 3], q = rnd(), out = q > 0.94 ? 1 + 0.10 * rnd() * rnd() : 1 - 0.38 * q * q;
    for (let k = 0; k < 3; k++) { const c0 = k === 0 ? CLOUD.x : k === 1 ? CLOUD.y : CLOUD.z, p = pos[a + k] + (pos[b + k] - pos[a + k]) * u + (pos[d + k] - pos[a + k]) * v; gp[i * 3 + k] = c0 + (p - c0) * (s === 5 ? 1 : out) + (rnd() - 0.5) * 0.004; }
    gr[i] = s + rnd() * 0.98; }
  const dots = new THREE.BufferGeometry(); dots.setAttribute('position', new THREE.BufferAttribute(gp, 3)); dots.setAttribute('aR', new THREE.BufferAttribute(gr, 1));
  const grain = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false,
    vertexShader: `${FADE} ${HOT} uniform float uPx, uFine, uNear, uDeep, uTime, uDpr, uSel[8]; attribute float aR; varying vec4 vC;
      void main(){ int s = int(aR); float r1 = fract(aR) / 0.98, r2 = fract(r1 * 91.7), r3 = fract(r1 * 437.3), r4 = fract(r1 * 1713.1), heat = hot(position, uTime);
        vec3 from = position - vec3(${CLOUD.x.toFixed(3)}, ${CLOUD.y.toFixed(3)}, ${CLOUD.z.toFixed(3)}), way = from / vec3(${CLOUD.wide}, ${CLOUD.up}, ${CLOUD.long}); float deep = length(way);
        vec3 p = position + 0.0011 * vec3(sin(uTime * 0.6 + r1 * 60.0), cos(uTime * 0.5 + r3 * 50.0), sin(uTime * 0.43 + r2 * 40.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0), mid = modelViewMatrix * vec4(position - from, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * way);
        float front = smoothstep(-1.0, 1.0, (mv.z - mid.z) / (length(modelViewMatrix[0].xyz) * 0.085)), keep = mix(1.0, mix(mix(0.16, 0.05, uDeep), 1.5, uSel[s]), uAny);
        int own = r4 > 0.93 ? int(fract(r4 * 77.0) * 6.99) : s; vec3 c0 = uCol[own];
        float key = 0.45 + 0.75 * max(dot(n, normalize(vec3(-0.25, 0.62, 0.74))), 0.0), rim = pow(1.0 - abs(n.z), 2.0), spark = step(0.988, r3);
        float wave = 0.75 + 0.6 * pow(0.5 + 0.5 * sin(uTime * 0.8 - position.z * 40.0 + position.y * 26.0 + 1.5 * sin(position.x * 40.0 + uTime * 0.23)), 3.0);
        float night = mix(0.14, 1.15, front * front) * key * (0.45 + 0.95 * r2) * (0.70 + 0.70 * heat) * wave * (1.0 + 0.5 * rim) + spark * 0.5 * (0.3 + 0.7 * front);
        float day = mix(0.16, 1.0, front * front) * (0.55 + 0.45 * r2);
        /* every point a little of its own: deeper, purer or lighter than its part */
        float grey = dot(c0, vec3(0.30, 0.55, 0.15)); vec3 pure = max(vec3(0.0), grey + (c0 - grey) * (1.25 + 0.5 * r3)), cn = mix(pure * (0.75 + 0.4 * r2), vec3(1.0, 0.96, 0.92), 0.55 * spark + 0.10 * heat * heat * r3), cd = mix(pure, vec3(1.0), 0.22 * smoothstep(0.8, 1.2, key)) * mix(0.72, 1.0, key * 0.6 + 0.4 * r3);
        float a = clamp(mix(day, night * mix(0.55, 1.0, uNear), uDark) * keep, 0.0, 1.0); vC = vec4(mix(cd, cn, uDark) * (1.0 + uHit[s] * 1.5), a);
        gl_PointSize = a < 0.01 ? 0.0 : clamp(uPx * (0.00072 + 0.00062 * r2 * r2 + 0.0007 * spark) * mix(1.0, 1.25, uAny * uSel[s]), uDpr * 0.9, 9.0); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = vC.a * smoothstep(1.0, 0.55, r); if (a < 0.008) discard; gl_FragColor = vec4(vC.rgb, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * mix(1.0, 0.72, uDark)); /* near points cover the far ones: they never add up to white */
      }` })); grain.renderOrder = 2; grain.frustumCulled = false;
  // The light around the dust: large, very faint puffs, a few hundred, so each part has a soft glow of its own colour.
  const HZ = 420, hazeGeo = new THREE.BufferGeometry(); hazeGeo.setAttribute('position', new THREE.BufferAttribute(gp.slice(0, HZ * 3), 3)); hazeGeo.setAttribute('aR', new THREE.BufferAttribute(gr.slice(0, HZ), 1));
  const haze = new THREE.Points(hazeGeo, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} ${HOT} uniform float uPx, uTime, uSel[8]; attribute float aR; varying vec4 vC;
      void main(){ int s = int(aR); float r1 = fract(aR); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float keep = mix(1.0, mix(0.10, 1.5, uSel[s]), uAny);
        vC = vec4(uCol[s], keep * mix(0.075, 0.012 + 0.075 * hot(position, uTime), uDark)); gl_PointSize = clamp(uPx * (0.030 + 0.020 * r1), 2.0, 220.0); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = (exp(-r * r * 3.2) - 0.04) * vC.a; if (a < 0.0) discard; gl_FragColor = vec4(vC.rgb, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }` })); haze.renderOrder = 1; haze.frustumCulled = false;

  // One dot for every note, on the surface of its part. Its place comes from the note's own id, on the model's own points, so
  // it never moves: the same note is the same dot, today and next year. Dots on the far side shine through, weaker.
  await rest();
  const beadGeo = new THREE.BufferGeometry(), BU = { ...U, uBeads: { value: 0 }, uPickBead: { value: -1 }, uGrow: { value: 1 }, uLive: { value: -1 } };
  const beads = new THREE.Points(beadGeo, new THREE.ShaderMaterial({ uniforms: BU, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} uniform float uPx, uDpr, uSel[8], uBeads, uPickBead, uTime, uGrow, uLive; attribute float aS, aI; varying vec4 vC; varying float vP;
      void main(){ int s = int(aS + 0.5); float live = 1.0 - step(0.5, abs(aI - uLive)); vP = max(1.0 - step(0.5, abs(aI - uPickBead)), live); vec4 mv = modelViewMatrix * vec4(position + normal * 0.0016, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal);
        float keep = max(mix(1.0, mix(0.45, 1.0, uSel[s]), uAny) * mix(0.62, 1.0, smoothstep(-0.15, 0.2, n.z)), vP) * uBeads; vC = vec4(uCol[s], keep);
        float beat = 1.0 + vP * 0.16 * sin(uTime * 4.0); gl_PointSize = keep < 0.02 ? 0.0 : clamp(uPx * 0.0150, 13.0 * uDpr, 20.0 * uDpr) * (1.0 + 0.75 * vP) * beat * mix(1.0, smoothstep(0.0, 0.35, uGrow), live); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; varying float vP; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.36, 0.27, r), glow = exp(-r * r * 3.6) - 0.028; if (glow < 0.0) discard;
        vec3 white = vec3(1.0, 0.985, 0.955), edge = mix(vC.rgb * 0.45, vC.rgb, uDark); float a = max(core, glow * mix(0.75, 0.95, uDark)); gl_FragColor = vec4(mix(edge, white, core), a * vC.a);
        #include <colorspace_fragment>
      }` })); beads.renderOrder = 8; beads.frustumCulled = false; beads.visible = false;
  // Notes that belong together: a thin stream of light from dot to dot, from the one part's colour into the other's.
  const linkGeo = new THREE.BufferGeometry(), STREAM = 110, links = new THREE.Points(linkGeo, new THREE.ShaderMaterial({ uniforms: BU, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} uniform float uPx, uDpr, uBeads, uPickBead, uTime, uGrow, uLive, uSel[8]; attribute vec4 aL; attribute vec2 aE; varying vec4 vC;
      void main(){ float t = aL.x; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float live = max(1.0 - step(0.5, abs(aE.x - uLive)), 1.0 - step(0.5, abs(aE.y - uLive))), mine = max(live, max(1.0 - step(0.5, abs(aE.x - uPickBead)), 1.0 - step(0.5, abs(aE.y - uPickBead))));
        float part = max(uSel[int(aL.y + 0.5)], uSel[int(aL.z + 0.5)]), rest = mix(0.42, mix(0.10, 0.55, part), uAny), pulse = exp(-pow((t - fract(uTime * 0.28 + aL.w) * 1.4 + 0.2) / 0.07, 2.0));
        float a = mix(uPickBead < -0.5 && uLive < -0.5 ? rest : 0.12, 0.95, mine) * (0.55 + 1.3 * pulse) * uBeads; a *= mix(1.0, step(t, uGrow) * (1.0 + 3.0 * exp(-pow((t - uGrow) / 0.05, 2.0)) * step(uGrow, 0.999)), live);
        vec3 c = mix(uCol[int(aL.y + 0.5)], uCol[int(aL.z + 0.5)], smoothstep(0.25, 0.75, t)); c = mix(c, vec3(1.0, 0.97, 0.93), uDark * (0.18 + 0.4 * pulse)); vC = vec4(c, clamp(a, 0.0, 1.0)); gl_PointSize = a < 0.01 ? 0.0 : uDpr * (1.5 + 1.0 * mine + 1.4 * pulse * mix(0.5, 1.0, mine)); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vC.a * smoothstep(1.0, 0.3, r); if (a < 0.008) discard; gl_FragColor = vec4(vC.rgb * a, a * (1.0 - uDark));
        #include <colorspace_fragment>
      }` })); links.renderOrder = 7; links.frustumCulled = false; links.visible = false;
  let beadIds = [], spots = null;
  const spotOf = (note) => { spots ||= SECTIONS.map((_, p) => { const mine = []; for (let i = 0; i < nv; i++) if (sec[i] === p && aO[i] > 0.62) mine.push(i); return mine; }); const list = spots[note.section]; if (!list?.length || note.section === 7) return -1; let h = 2166136261; for (const ch of String(note.id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; return list[((h ^ (h >>> 13)) >>> 0) % list.length]; };
  // notes: [{ id, section }], pairs: [[id, id]], live: the id of the note being written (its lines grow out of it).
  const setNotes = (notes, pairs = [], live = null) => {
    const at = new Map(), three = (arr, i) => [arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]], p = [], n = [], s = [], ii = []; beadIds = [];
    for (const note of notes) { const i = spotOf(note); if (i < 0) continue; at.set(note.id, [i, beadIds.length]); p.push(...three(pos, i)); n.push(...three(nor, i)); s.push(sec[i]); ii.push(beadIds.length); beadIds.push(note.id); }
    for (const [name, arr, size] of [['position', p, 3], ['normal', n, 3], ['aS', s, 1], ['aI', ii, 1]]) beadGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
    const lp2 = [], ll = [], le = [], A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), mid2 = new THREE.Vector3(BRAIN_AT.x, BRAIN_AT.y, BRAIN_AT.z), P = new THREE.Vector3();
    for (const [one, two] of pairs) { let a = at.get(one), b = at.get(two); if (!a || !b || a === b) continue; if (two === live) [a, b] = [b, a]; /* it grows out of the note being written */
      A.fromArray(three(pos, a[0])); B.fromArray(three(pos, b[0])); M.addVectors(A, B).multiplyScalar(0.5).sub(mid2); const far = A.distanceTo(B), out = M.length() || 1; M.multiplyScalar((out + 0.018 + far * 0.38) / out).add(mid2); const phase = rnd();
      for (let k = 0; k < STREAM; k++) { const t = k / (STREAM - 1), u = 1 - t; P.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(M, 2 * u * t).addScaledVector(B, t * t); lp2.push(P.x, P.y, P.z); ll.push(t, sec[a[0]], sec[b[0]], phase); le.push(a[1], b[1]); } }
    for (const [name, arr, size] of [['position', lp2, 3], ['aL', ll, 4], ['aE', le, 2]]) linkGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
    BU.uLive.value = live && at.has(live) ? at.get(live)[1] : -1; };

  // The cord: a soft tube with its two swellings (arms and legs), then a horse's tail of nerves.
  const spine = new THREE.CatmullRomCurve3(CORD.map(([y, z]) => new THREE.Vector3(0, y, z)));
  const NU = { ...U, uPal: { value: Array.from({ length: 16 }, () => new THREE.Color()) }, uLitG: { value: new Array(16).fill(0) }, uWave: { value: -1 }, uShow: { value: 0 }, uInk: { value: new THREE.Color(theme('--text', '#141413')) } };
  const tube = (() => { const p = [], n = [], u = [], ix = [], R = 14, L = 150, P = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3();
    for (let i = 0; i <= L; i++) { const f = i / L; spine.getPoint(f, P); spine.getTangent(f, T); Y.crossVectors(T, X).normalize(); const y = P.y;
      const r = (0.0040 + 0.0017 * Math.exp(-(((y - 0.63) / 0.045) ** 2)) + 0.0016 * Math.exp(-(((y - 0.27) / 0.035) ** 2)) + 0.0042 * Math.exp(-(((y - 0.742) / 0.022) ** 2))) * Math.min(1, (1 - f) * 9 + 0.05);
      for (let k = 0; k <= R; k++) { const a = k / R * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); p.push(P.x + x * r * 1.25, P.y + Y.y * z * r, P.z + Y.z * z * r); n.push(x, Y.y * z, Y.z * z); u.push(f); } }
    for (let i = 0; i < L; i++) for (let k = 0; k < R; k++) { const a = i * (R + 1) + k; ix.push(a, a + 1, a + R + 1, a + 1, a + R + 2, a + R + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(u, 1)); g.setIndex(ix); return g; })();
  const cord = new THREE.Mesh(tube, new THREE.ShaderMaterial({ uniforms: NU, transparent: true, side: THREE.DoubleSide,
    vertexShader: 'attribute float aT; varying vec3 vN; varying float vT; void main(){ vT = aT; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uCol[8]; uniform float uDark, uShow, uWave, uTime; uniform float uSel[8]; varying vec3 vN; varying float vT; ${NOISE} ${LIGHT}
      void main(){ vec3 n = normalize(vN); vec3 c = uCol[7]; float ring = 0.86 + 0.14 * smoothstep(0.0, 0.16, abs(fract(vT * 31.0) - 0.5)); ring *= 0.80 + 0.35 * h31(floor(vec3(vT * 900.0, n.x * 7.0, 1.0))); vec3 col = mix(c * bodyLight(n) * ring, c * (0.35 + 0.6 * max(n.z, 0.0)) * ring, uDark);
        float w = exp(-pow((vT - uWave) / 0.05, 2.0)) * step(0.0, uWave); float beat = uSel[7] * exp(-pow((fract(uTime * 0.35) * 1.3 - vT) / 0.045, 2.0));
        col += mix(vec3(0.35, 0.16, 0.08), vec3(1.3, 0.85, 0.6), uDark) * (w * 1.4 + beat); gl_FragColor = vec4(col * mix(1.0, mix(0.030, 0.20, uSel[7]), uDark), uShow * smoothstep(0.0, 0.07, vT) * mix(1.0, 0.85, uDark));
        #include <colorspace_fragment>
      }` })); cord.renderOrder = 1; cord.frustumCulled = false;

  await rest();
  const PATH = 40, routes = [], lp = [], lt = [], lg = [], lr = [], V = (a) => new THREE.Vector3(...a);
  for (const [key, [y0, via]] of Object.entries(ROUTES)) { const g = groups.indexOf(key) + 1, verts = groupVerts(g); if (!verts.length) continue;
    for (const side of [1, -1]) { const mine = verts.filter((v) => v[0] * side > 0.008); if (!mine.length) continue;
      for (let s = 0; s < 11; s++) { const end = mine[(rnd() * mine.length) | 0], y = y0 + (rnd() - 0.5) * 0.05, f = Math.min(0.985, Math.max(0.02, (0.742 - y) / 0.537)), root = spine.getPoint(f), j = () => (rnd() - 0.5) * 0.012;
        const last = via.length ? via[via.length - 1] : [0.03, root.y - 0.005, root.z]; const pts = [root, V([side * 0.022, root.y - 0.012 + j() * 0.3, root.z - 0.004])];
        if (key === 'traps') pts.push(V([side * 0.05, y - 0.03, -0.035])); for (const v of via) pts.push(V([side * (v[0] + j()), v[1] + j(), v[2] + j()]));
        pts.push(V([(side * last[0] + end[0]) / 2 + j(), (last[1] + end[1]) / 2 + j(), (last[2] + end[2]) / 2 + j()]), V(end)); const path = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), N = 34, r = rnd(); routes.push([path, g]); let was = null;
        for (let i = 0; i <= N; i++) { const p = path.getPoint(i / N); if (was) { lp.push(was.x, was.y, was.z, p.x, p.y, p.z); lt.push((i - 1) / N, i / N); lg.push(g, g); lr.push(r, r); } was = p; } } } }
  const nerveGeo = new THREE.BufferGeometry(); for (const [name, arr, size] of [['position', lp, 3], ['aT', lt, 1], ['aG', lg, 1], ['aR', lr, 1]]) nerveGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
  const NV = `uniform vec3 uPal[16]; uniform float uLitG[16]; uniform float uTime, uShow, uDark, uWave, uAnyLit; uniform float uSel[8]; attribute float aT, aG, aR; varying vec4 vC;
    float beat(int g){ float at = fract(uTime * 0.32 + aR * 0.18) * 1.5 - 0.25; return exp(-pow((aT - at) / 0.055, 2.0)) * max(uLitG[g], uSel[7] * 0.55 * (1.0 - uAnyLit)); }`;
  NU.uAnyLit = { value: 0 };
  const nerves = new THREE.LineSegments(nerveGeo, new THREE.ShaderMaterial({ uniforms: NU, transparent: true, depthWrite: false,
    vertexShader: `${NV} uniform vec3 uCol[8]; void main(){ int g = int(aG + 0.5); float on = mix(0.42 + 0.3 * uSel[7], uLitG[g], uAnyLit * 0.9), b = beat(g); vec3 c = mix(uPal[g] * 0.8, mix(uPal[g], vec3(1.0, 0.9, 0.8), 0.15) * 1.15, uDark);
      vC = vec4(c + b * mix(vec3(0.0), vec3(0.8, 0.6, 0.45), uDark), uShow * mix(1.0, 0.16, uDark) * clamp(on * (1.0 - 0.45 * aT) + b, 0.0, 1.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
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
  const TR = 190, tracts = []; for (let i = 0; i < TR; i++) { const one = (rnd() * nv) | 0; let two = (rnd() * nv) | 0; for (let k = 0; k < 12 && (sec[two] === sec[one] || sec[two] === 7 || (rnd() < 0.85 && pos[two * 3] * pos[one * 3] < 0)); k++) two = (rnd() * nv) | 0; if (sec[one] === 7 || sec[two] === 7) continue;
    const A = V([pos[one * 3], pos[one * 3 + 1], pos[one * 3 + 2]]), B = V([pos[two * 3], pos[two * 3 + 1], pos[two * 3 + 2]]), core = V([(A.x + B.x) * 0.25, 0.800 + (rnd() - 0.5) * 0.03, -0.008 + (rnd() - 0.5) * 0.04]); tracts.push([new THREE.QuadraticBezierCurve3(A, core, B), 20 + sec[one] * 8 + sec[two]]); }
  await rest();
  const NR = routes.length; routes.push(...tracts);
  const CR = 60; for (let i = 0; i < CR; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (i % 3 ? 0.0068 : 0.0145); routes.push([{ getPoint: (f) => { const p = spine.getPoint(f), w = 1 + 0.35 * Math.sin(f * 60 + a), thin = Math.min(1, (1 - f) * 6 + 0.1); return p.set(p.x + Math.cos(a) * d * w * thin * 1.3, p.y, p.z + Math.sin(a) * d * w * thin); } }, 0]); }
  const tex = new Float32Array(PATH * routes.length * 4); routes.forEach(([path, g], k) => { for (let i = 0; i < PATH; i++) { const p = path.getPoint(i / (PATH - 1)); tex.set([p.x, p.y, p.z, g], (k * PATH + i) * 4); } });
  const pathTex = new THREE.DataTexture(tex, PATH, routes.length, THREE.RGBAFormat, THREE.FloatType); pathTex.needsUpdate = true; NU.uPath = { value: pathTex }; NU.uDpr = U.uDpr;
  await rest();
  const F = 44000, fk = new Float32Array(F * 3), ft = new Float32Array(F), fr = new Float32Array(F); for (let i = 0; i < F; i++) { const kind = rnd(), k = kind < 0.46 ? routes.length - CR + ((rnd() * CR) | 0) : kind < 0.76 ? NR + ((rnd() * tracts.length) | 0) : (rnd() * NR) | 0; fk[i * 3] = k; fk[i * 3 + 1] = rnd() - 0.5; fk[i * 3 + 2] = rnd() - 0.5; ft[i] = rnd(); fr[i] = rnd(); }
  const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute('position', new THREE.BufferAttribute(fk, 3)); flowGeo.setAttribute('aT', new THREE.BufferAttribute(ft, 1)); flowGeo.setAttribute('aR', new THREE.BufferAttribute(fr, 1));
  const flow = new THREE.Points(flowGeo, new THREE.ShaderMaterial({ uniforms: NU, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `uniform sampler2D uPath; uniform vec3 uPal[16], uCol[8]; uniform float uLitG[16], uSel[8]; uniform float uTime, uShow, uDark, uAnyLit, uPx, uDpr, uAny, uWave, uNear; attribute float aT, aR; varying vec4 vC;
      void main(){ int k = int(position.x + 0.5); float r2 = fract(aR * 53.3), t = fract(aT + uTime * (0.012 + 0.022 * r2)), f = t * ${PATH - 1}.0; int i = int(f); vec4 a = texelFetch(uPath, ivec2(i, k), 0), b = texelFetch(uPath, ivec2(min(i + 1, ${PATH - 1}), k), 0); int g = int(a.w + 0.5); bool cord = g == 0;
        vec3 p = mix(a.xyz, b.xyz, f - float(i)); float off = cord ? 0.0008 : 0.0022 + 0.004 * t; p += vec3(position.y, position.z, fract(aR * 17.0) - 0.5) * off;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
        bool tract = g >= 20; int sA = tract ? (g - 20) / 8 : 0, sB = tract ? (g - 20) - sA * 8 : 0; if (tract) g = 0;
        float mine = tract ? max(uSel[sA], uSel[sB]) : 0.0, lit = tract ? mix(1.0, 0.10 + 1.5 * mine, uAny) : cord ? 1.0 : mix(0.42 + 0.45 * uSel[7], uLitG[g] * 1.5 + 0.10, uAnyLit), spark = step(0.985, r2);
        float pulse = exp(-pow((t - fract(uTime * 0.16) * 1.5 + 0.25) / 0.09, 2.0)), w = cord ? exp(-pow((t - uWave) / 0.05, 2.0)) * step(0.0, uWave) : 0.0;
        /* what flows down the cord has the colours of the parts it comes from; with Training open it is all Training's */
        vec3 from = mix(uCol[int(fract(aR * 13.7) * 6.99)], uCol[6], max(uSel[7], uAnyLit));
        vec3 c = tract ? mix(uCol[sA], uCol[sB], t) : cord ? mix(from, vec3(1.0, 0.97, 0.92), mix(0.8, 0.02 + 0.30 * spark, uDark)) : mix(uCol[6], uPal[g] * 1.15, smoothstep(0.04, 0.45, t)); c = mix(c, vec3(1.0), 0.10 * pulse * uDark);
        float al = mix(0.8, 1.0, uDark) * (tract ? 1.0 : uShow) * lit * (tract ? (0.03 + 0.17 * r2 * r2) : cord ? (0.10 + 0.42 * r2 * r2) * mix(1.0, 0.35 + 0.9 * uSel[7], uAny) : (0.28 + 0.60 * r2 * r2) * (1.0 - 0.55 * t)) * (0.7 + 0.9 * pulse) + spark * 0.45 * (tract ? 0.45 : uShow) * lit + w * 1.2;
        al *= mix(0.40, 1.0, uNear); al *= smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.9, t); vC = vec4(c, min(al, 1.2)); gl_PointSize = al < 0.01 ? 0.0 : clamp(uPx * (0.00045 + 0.00060 * r2 * r2 + 0.0006 * spark), uDpr * 1.1, 7.0); }`,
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
    vertexShader: `uniform float uDark, uPx, uTime, uDpr, uFine, uNear; attribute float aR, aF; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal); float side = max(0.0, 1.0 - abs(n.z)), r2 = fract(aR * 71.3), front = step(0.0, n.z);
        vA = uDark * mix(0.55, 1.0, uFine) * mix(0.07, 1.0, uNear) * (0.02 + 0.08 * pow(side, 2.0) + 0.46 * pow(side, 7.0)) * (0.35 + 0.65 * r2) * mix(0.25, 1.0, front) * smoothstep(0.66, 0.70, position.y) * aF * (0.85 + 0.15 * sin(uTime + aR * 50.0)); gl_PointSize = vA < 0.012 ? 0.0 : clamp(uPx * (0.0005 + 0.0004 * r2), uDpr * 1.0, 5.0); }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vA * smoothstep(1.0, 0.4, r); if (a < 0.005) discard; gl_FragColor = vec4(vec3(0.90, 0.93, 1.0) * a, 0.0);
        #include <colorspace_fragment>
      }` })); glass.renderOrder = 6; glass.frustumCulled = false;

  const parts = [mesh, grain, beads, cord, nerves, sparks, glass, haze, flow, links];
  /* how many grains: as many as the size on screen can show (share 0 to 1) */
  const crowd = (share) => { dots.setDrawRange(0, Math.round(G * share)); skullGeo.setDrawRange(0, Math.round(HEAD_DUST * Math.max(0.4, share))); flowGeo.setDrawRange(0, Math.round(F * share)); };
  return { parts, mesh, grain, beads, links, cord, nerves, sparks, glass, haze, flow, BU, beadIds: () => beadIds, setHead, crowd, U, NU, centre, setNotes, recolour, tone(dark) { for (let i = 0; i < 8; i++) col[i].copy(day[i]).lerp(night[i], dark); },
    dispose() { for (const p of parts) { p.material.dispose(); p.geometry.dispose(); } pathTex.dispose(); } };
}

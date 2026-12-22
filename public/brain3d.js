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
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), aS = new Float32Array(nv), aO = new Float32Array(nv);
  for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q[i * 3 + k] / 32767 * e + c[k]; nor[i * 3 + k] = n8[i * 3 + k] / 127; } aS[i] = sec[i]; aO[i] = ao8[i] / 255; }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Which way each part steps aside, so there is clear air between the parts (one half of the brain at a time).
  const mid = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < nv; i++) { const m = mid[sec[i] * 2 + (pos[i * 3] < 0 ? 1 : 0)]; m[0] += pos[i * 3]; m[1] += pos[i * 3 + 1]; m[2] += pos[i * 3 + 2]; m[3]++; }
  const push = mid.map((m, k) => { const s = k >> 1, v = m[3] ? [m[0] / m[3], m[1] / m[3] - 0.805, m[2] / m[3] - BRAIN_AT.z] : [0, 0, 0]; if (s === 5) return [v[0] * 0.2, 0, 0]; if (s >= 6) v[0] = 0; if (s === 7) return [0, -0.6, 0]; const l = Math.hypot(...v) || 1; return v.map((x) => x / l); });
  const aP = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) aP.set(push[sec[i] * 2 + (pos[i * 3] < 0 ? 1 : 0)], i * 3);
  const centre = SECTIONS.map((_, s) => { const a = mid[s * 2], b = mid[s * 2 + 1], w = a[3] + b[3] || 1; return new THREE.Vector3(Math.abs(a[0]) / (a[3] || 1), (a[1] + b[1]) / w, (a[2] + b[2]) / w); });
  centre[7].set(0, 0.45, -0.07);

  const geo = new THREE.BufferGeometry();
  for (const [name, arr, size] of [['position', pos, 3], ['normal', nor, 3], ['aS', aS, 1], ['aO', aO, 1], ['aP', aP, 3]]) geo.setAttribute(name, new THREE.BufferAttribute(arr, size));
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere(); geo.userData.sec = sec;

  const col = SECTIONS.map((s) => new THREE.Color(theme(s.color, '#C96442')));
  const U = { uCol: { value: col }, uOn: { value: new Array(8).fill(1) }, uSel: { value: new Array(8).fill(0) }, uAny: { value: 0 }, uGap: { value: 0.0035 }, uDark: { value: 0 }, uTime: { value: 0 }, uPx: { value: 1 }, uFine: { value: 0 }, uNear: { value: 1 }, uDeep: { value: 0 }, uDpr: { value: 1 }, uHit: { value: new Array(8).fill(0) }, uBg: { value: new THREE.Color(theme('--bg', '#FAF9F5')) } };
  // Day and night colours: at night each part is a light, so its colour is lifted until it glows on black.
  const day = SECTIONS.map(() => new THREE.Color()), night = SECTIONS.map(() => new THREE.Color()), hsl = {};
  const recolour = () => SECTIONS.forEach((part, i) => { day[i].set(theme(part.color, '#C96442')); day[i].getHSL(hsl, THREE.SRGBColorSpace); const pale = hsl.l > 0.72; if (pale) night[i].setHSL((hsl.h + 0.97) % 1, Math.min(1, hsl.s * 1.05), 0.80, THREE.SRGBColorSpace); else night[i].setHSL(hsl.h, Math.min(0.86, hsl.s * 1.25 + 0.12), Math.min(0.84, 0.5 + (hsl.l - 0.35) * 0.76), THREE.SRGBColorSpace); }); /* a pale colour stays light, never brown; the others get clean and bright; dark blue stays the darkest */
  recolour();
  const GLOW = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
  const STEP = `uniform float uSel[8]; uniform float uGap; attribute float aS; attribute float aO; attribute vec3 aP; vec3 apart(vec3 p, int s){ return p + aP * (uGap + uSel[s] * 0.010); }`;
  const FADE = `uniform vec3 uCol[8]; uniform float uAny; uniform float uDark; uniform float uHit[8];`;

  // The parts. By day: smooth, in the body's own light, each fold drawn in a deeper tone of its own colour. At night:
  // glass lit from inside. Its folds and edges shine, and you see the parts behind it.
  const mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, ...GLOW,
    vertexShader: `${STEP} ${FADE} uniform float uDeep; varying vec3 vN, vC, vP; varying float vO, vK, vH, vDim, vEnd; varying vec3 vV;
      void main(){ int s = int(aS + 0.5); vC = uCol[s]; vO = aO; vP = position; float only = mix(1.0, uSel[s], uAny); vK = mix(only, mix(1.0, only, uDeep), uDark); vDim = mix(0.35, 1.0, only); vEnd = s == 7 ? smoothstep(0.717, 0.752, position.y) : 1.0; vH = uHit[s];
        vec4 mv = modelViewMatrix * vec4(apart(position, s), 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uDark, uFine, uAny, uTime; varying vec3 vN, vC, vP, vV; varying float vO, vK, vH, vDim, vEnd; ${NOISE} ${HOT} ${LIGHT}
      void main(){ if (vK < 0.996 && h31(vec3(floor(gl_FragCoord.xy / 1.5), 1.0)) > vK) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); float fold = smoothstep(0.02, 0.72, vO), rim = 1.0 - clamp(dot(n, normalize(vV)), 0.0, 1.0);
        vec3 deep = mix(vC, vC * vC, 0.55), top = mix(vC, vec3(1.0), 0.04 + 0.30 * uFine);
        vec3 lit = mix(deep, top, smoothstep(0.05, 0.80, fold)) * mix(vec3(1.0), bodyLight(n), 0.55) * mix(0.92, 1.04, fold); lit = mix(lit, deep, 0.65 * pow(rim, 2.6));
        lit += vec3(1.0, 0.98, 0.96) * 0.06 * pow(max(dot(n, normalize(vec3(0.3, 0.55, 0.78))), 0.0), 18.0);
        float key = max(dot(n, normalize(vec3(0.35, 0.6, 0.7))), 0.0), crown = smoothstep(0.45, 1.0, vO), pick = uAny * step(0.9, vDim);
        /* at night the part itself is nearly dark: a body for the dust to sit on, so near folds hide the far ones */
        vec3 night = vC * vC * (0.002 + 0.050 * pow(hot(vP, uTime), 2.0) * (0.3 + key) + 0.006 * crown * key + 0.03 * pow(rim, 3.0)) * (1.0 + 0.6 * pick) * vDim * vEnd;
        float cover = mix(1.0, 0.80 * vEnd, uDark); vec3 col = mix(lit, night, uDark); col += mix(vC * 0.45, vC * 0.5, uDark) * vH;
        gl_FragColor = vec4(col, cover);
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 1; mesh.frustumCulled = false;

  // The glow behind the glass: the edges of every surface, near and far, added up like light. With one part picked the
  // others keep only this, so you still see where in the brain you are.
  // Drawn twice at night: faintly for everything, so you sense the depth, and brightly for what faces you, so the parts
  // stay apart from each other.
  const web = (near) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false, depthTest: near, side: near ? THREE.FrontSide : THREE.DoubleSide,
    vertexShader: `${STEP} ${FADE} uniform float uDeep; varying vec3 vN, vV, vC; varying float vK, vO;
      void main(){ int s = int(aS + 0.5); vC = uCol[s]; vO = aO; float far = s == 5 ? 0.6 : 1.0;
        vK = ${near ? 'uDark * mix(1.0, mix(mix(0.26, 0.04, uDeep), 1.02, uSel[s]), uAny)' : 'mix(uAny * (1.0 - uSel[s]) * far, mix(0.045, mix(mix(0.035, 0.075, uDeep), 0.05, uSel[s]), uAny) * far, uDark)'}; if (s == 7) vK *= mix(1.0, smoothstep(0.717, 0.752, position.y), uDark); vec4 mv = modelViewMatrix * vec4(apart(position, s), 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;${near ? ' gl_Position.z -= 0.00004 * gl_Position.w;' : ''} }`,
    fragmentShader: `uniform float uDark, uNear; varying vec3 vN, vV, vC; varying float vK, vO;
      void main(){ if (vK < 0.01) discard; float rim = max(0.0, 1.0 - abs(dot(normalize(vN), normalize(vV))));
        ${near ? 'float a = vK * (0.002 + 0.13 * pow(rim, 3.0) + 0.008 * smoothstep(0.55, 1.0, vO)); vec3 c = mix(vC, vec3(1.0), 0.12 * pow(rim, 6.0));' : 'float a = vK * (0.006 + 0.20 * pow(rim, 3.2)); vec3 c = mix(vC * 1.6, vC, uDark);'}
        a *= mix(1.0, mix(0.40, 1.0, uNear), uDark); gl_FragColor = vec4(c * a, a * (1.0 - uDark));
        #include <colorspace_fragment>
      }` })); m.renderOrder = 2; m.frustumCulled = false; return m; };
  const shell = web(false), glow = web(true);

  // The grains. By day they are ink: more of them where a fold is deep, the way an anatomy book shades with dots.
  // At night they are the light: they sit on the ridges, so every fold is readable.
  const nt = ni / 3, area = new Float32Array(nt); let total = 0;
  for (let t = 0; t < nt; t++) { const [a, b, d] = [idx[t * 3] * 3, idx[t * 3 + 1] * 3, idx[t * 3 + 2] * 3], u = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]), v = [0, 1, 2].map((k) => pos[d + k] - pos[a + k]);
    const open = (aO[a / 3] + aO[b / 3] + aO[d / 3]) / 3, s = sec[idx[t * 3]];
    area[t] = total += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) * (s === 5 ? 1.3 : 0.12 + Math.min(1, open * 1.4)); }
  const G = 210000, gp = new Float32Array(G * 3), gn = new Float32Array(G * 3), gs = new Float32Array(G), go = new Float32Array(G), gd = new Float32Array(G * 3), gr = new Float32Array(G), shuffle = (n) => { const o2 = new Uint32Array(n).map((_, i) => i); for (let i = n - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0, was = o2[i]; o2[i] = o2[j]; o2[j] = was; } return o2; }, order = shuffle(G); let t = 0; /* in random order, so a small brain can draw only the first part of them */
  for (let k0 = 0; k0 < G; k0++) { if (!(k0 & 16383)) await rest(); const i = order[k0], want = (k0 + rnd()) / G * total; while (t < nt - 1 && area[t] < want) t++; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [a, b, d] = [idx[t * 3], idx[t * 3 + 1], idx[t * 3 + 2]], mix = (arr, k, n) => arr[a * n + k] + (arr[b * n + k] - arr[a * n + k]) * u + (arr[d * n + k] - arr[a * n + k]) * v;
    for (let k = 0; k < 3; k++) { gn[i * 3 + k] = mix(nor, k, 3); gp[i * 3 + k] = mix(pos, k, 3) + gn[i * 3 + k] * 0.0004; gd[i * 3 + k] = aP[a * 3 + k]; } gs[i] = sec[a]; go[i] = mix(aO, 0, 1); gr[i] = rnd(); }
  const dots = new THREE.BufferGeometry(); for (const [name, arr, size] of [['position', gp, 3], ['normal', gn, 3], ['aS', gs, 1], ['aO', go, 1], ['aP', gd, 3], ['aR', gr, 1]]) dots.setAttribute(name, new THREE.BufferAttribute(arr, size));
  // At night the brain is dust that glows: every grain sits on a fold, a few float just off it and drift. Close to you
  // it is bright, away from you it fades, and a slow wave of thought runs through it.
  const grain = new THREE.Points(dots, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false,
    vertexShader: `${STEP} ${FADE} ${HOT} uniform float uPx, uFine, uNear, uDeep, uTime, uDpr; attribute float aR; varying vec4 vC;
      void main(){ int s = int(aS + 0.5); float r2 = fract(aR * 91.7), r3 = fract(aR * 437.3), loose = uDark * step(0.86, r2), heat = hot(position, uTime);
        vec3 p = apart(position, s) + normal * loose * (0.0008 + 0.0135 * r3 * r3 * r3) + loose * 0.0016 * vec3(sin(uTime * 0.5 + aR * 60.0), cos(uTime * 0.43 + r3 * 50.0), sin(uTime * 0.37 + r2 * 40.0));
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal);
        float keep = mix(1.0, mix(mix(0.20, 0.06, uDeep), 1.05 + 0.5 * uDeep, uSel[s]), uAny), dayKeep = mix(1.0, uSel[s], uAny), fold = smoothstep(0.02, 0.72, aO), front = smoothstep(-0.05, 0.25, n.z);
        float ink = (1.0 - uDark) * smoothstep(0.70, 0.12, fold + 0.55 * aR) * 0.30 * front * dayKeep;
        float key = 0.30 + 0.85 * max(dot(n, normalize(vec3(0.30, 0.55, 0.78))), 0.0), rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
        float wave = 0.72 + 0.55 * pow(0.5 + 0.5 * sin(uTime * 0.7 - position.z * 34.0 + position.y * 22.0 + 1.5 * sin(position.x * 40.0 + uTime * 0.23)), 3.0), spark = step(0.990, r3);
        /* dense where it is hot, thin and sparkling between: light made of dust, never a painted lump */
        float few = step(1.0 - mix(0.16, 1.0, heat * heat), fract(aR * 211.3));
        float glow = uDark * few * (0.05 + 0.85 * smoothstep(0.10, 0.95, aO)) * key * (0.16 + 1.05 * r2 * r2) * (0.40 + 1.35 * heat) * wave * smoothstep(-0.25, 0.15, n.z) * keep * (1.0 + 0.7 * rim) + uDark * loose * 0.30 * keep * r2 + uDark * spark * 0.62 * keep * (0.35 + 0.65 * front);
        float lum = dot(uCol[s], vec3(0.33)); vec3 deep = uCol[s] * mix(vec3(1.0), uCol[s], 0.55 * (1.0 - smoothstep(0.30, 0.50, lum))), white = mix(uCol[s], vec3(1.0, 0.95, 0.90), 0.05 + 0.40 * spark + 0.22 * heat * heat * r3);
        vec3 c = mix(uCol[s] * uCol[s] * 0.5, mix(deep, white, clamp(smoothstep(0.35, 1.0, aO) * key * 0.8 + 0.35 * r3 - 0.1, 0.0, 1.0)), uDark);
        float a = clamp(ink * uFine + glow * mix(0.70, 1.0, uFine) * mix(0.30, 1.0, uNear), 0.0, 1.0); vC = vec4(c * (1.0 + uHit[s] * 1.5), a);
        gl_PointSize = clamp(uPx * mix(0.00062 + 0.0004 * aR, 0.00036 + 0.00050 * r2 * r2 + 0.0008 * spark, uDark), uDpr * mix(1.0, 0.8, uDark), 7.0) * (vC.a < 0.01 ? 0.0 : 1.0); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = vC.a * smoothstep(1.0, 0.45, r); if (a < 0.008) discard; gl_FragColor = vec4(vC.rgb * a, a * (1.0 - uDark));
        #include <colorspace_fragment>
      }` })); grain.renderOrder = 2; grain.frustumCulled = false;
  // The light around the dust: large, very faint puffs, a few hundred, so each part has a soft glow of its own colour.
  const HZ = 520, hz = {}; for (const [name, arr, size] of [['position', gp, 3], ['normal', gn, 3], ['aS', gs, 1], ['aO', go, 1], ['aP', gd, 3], ['aR', gr, 1]]) { const some = new Float32Array(HZ * size); for (let i = 0; i < HZ; i++) for (let k = 0; k < size; k++) some[i * size + k] = arr[Math.floor(i * G / HZ) * size + k]; hz[name] = [some, size]; }
  const hazeGeo = new THREE.BufferGeometry(); for (const [name, [arr, size]] of Object.entries(hz)) hazeGeo.setAttribute(name, new THREE.BufferAttribute(arr, size));
  const haze = new THREE.Points(hazeGeo, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${STEP} ${FADE} ${HOT} uniform float uPx, uTime; attribute float aR; varying vec3 vC;
      void main(){ int s = int(aS + 0.5); vec4 mv = modelViewMatrix * vec4(apart(position, s), 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal);
        vC = uCol[s] * uDark * mix(1.0, mix(0.12, 1.35, uSel[s]), uAny) * smoothstep(-0.3, 0.4, n.z) * (0.012 + 0.115 * pow(hot(position, uTime), 2.0)) * (1.0 + 0.25 * sin(uTime * 0.8 + aR * 30.0)); gl_PointSize = clamp(uPx * (0.022 + 0.018 * aR), 2.0, 180.0); }`,
    fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = exp(-r * r * 3.2) - 0.04; if (a < 0.0) discard; gl_FragColor = vec4(vC * a, 0.0); }` })); haze.renderOrder = 5; haze.frustumCulled = false;

  // One dot for every note, on the surface of its part. Its place comes from the note's own id, on the model's own points, so
  // it never moves: the same note is the same dot, today and next year. Dots on the far side shine through, weaker.
  const beadGeo = new THREE.BufferGeometry(), BU = { ...U, uBeads: { value: 0 }, uPickBead: { value: -1 }, uGrow: { value: 1 }, uLive: { value: -1 } };
  const beads = new THREE.Points(beadGeo, new THREE.ShaderMaterial({ uniforms: BU, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `${STEP} ${FADE} uniform float uPx, uDpr, uBeads, uPickBead, uTime, uGrow, uLive; attribute float aI; varying vec4 vC; varying float vP;
      void main(){ int s = int(aS + 0.5); float live = 1.0 - step(0.5, abs(aI - uLive)); vP = max(1.0 - step(0.5, abs(aI - uPickBead)), live); vec4 mv = modelViewMatrix * vec4(apart(position, s) + normal * 0.0016, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal);
        float keep = max(mix(1.0, mix(0.45, 1.0, uSel[s]), uAny) * mix(0.62, 1.0, smoothstep(-0.15, 0.2, n.z)), vP) * uBeads; vC = vec4(uCol[s], keep);
        float beat = 1.0 + vP * 0.16 * sin(uTime * 4.0); gl_PointSize = keep < 0.02 ? 0.0 : clamp(uPx * 0.0150, 13.0 * uDpr, 20.0 * uDpr) * (1.0 + 0.75 * vP) * beat * mix(1.0, smoothstep(0.0, 0.35, uGrow), live); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; varying float vP; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.36, 0.27, r), glow = exp(-r * r * 3.6) - 0.028; if (glow < 0.0) discard;
        vec3 white = vec3(1.0, 0.985, 0.955), edge = mix(vC.rgb * 0.45, vC.rgb, uDark); float a = max(core, glow * mix(0.75, 0.95, uDark)); gl_FragColor = vec4(mix(edge, white, core), a * vC.a);
        #include <colorspace_fragment>
      }` })); beads.renderOrder = 8; beads.frustumCulled = false; beads.visible = false;
  // Notes that belong together: a thin stream of light from dot to dot, from the one part's colour into the other's.
  const linkGeo = new THREE.BufferGeometry(), STREAM = 110, links = new THREE.Points(linkGeo, new THREE.ShaderMaterial({ uniforms: BU, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `${FADE} uniform float uGap, uPx, uDpr, uBeads, uPickBead, uTime, uGrow, uLive, uSel[8]; attribute vec3 aP; attribute vec4 aL; attribute vec2 aE; varying vec4 vC;
      void main(){ float t = aL.x; vec4 mv = modelViewMatrix * vec4(position + aP * uGap, 1.0); gl_Position = projectionMatrix * mv; float live = max(1.0 - step(0.5, abs(aE.x - uLive)), 1.0 - step(0.5, abs(aE.y - uLive))), mine = max(live, max(1.0 - step(0.5, abs(aE.x - uPickBead)), 1.0 - step(0.5, abs(aE.y - uPickBead))));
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
    const at = new Map(), three = (arr, i) => [arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]], p = [], n = [], s = [], w = [], ii = []; beadIds = [];
    for (const note of notes) { const i = spotOf(note); if (i < 0) continue; at.set(note.id, [i, beadIds.length]); p.push(...three(pos, i)); n.push(...three(nor, i)); s.push(sec[i]); w.push(...three(aP, i)); ii.push(beadIds.length); beadIds.push(note.id); }
    for (const [name, arr, size] of [['position', p, 3], ['normal', n, 3], ['aS', s, 1], ['aP', w, 3], ['aI', ii, 1], ['aO', s.map(() => 1), 1]]) beadGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
    const lp2 = [], lw = [], ll = [], le = [], A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), mid2 = new THREE.Vector3(BRAIN_AT.x, BRAIN_AT.y, BRAIN_AT.z), P = new THREE.Vector3();
    for (const [one, two] of pairs) { let a = at.get(one), b = at.get(two); if (!a || !b || a === b) continue; if (two === live) [a, b] = [b, a]; /* it grows out of the note being written */
      A.fromArray(three(pos, a[0])); B.fromArray(three(pos, b[0])); M.addVectors(A, B).multiplyScalar(0.5).sub(mid2); const far = A.distanceTo(B), out = M.length() || 1; M.multiplyScalar((out + 0.018 + far * 0.38) / out).add(mid2); const wa = three(aP, a[0]), wb = three(aP, b[0]), phase = rnd();
      for (let k = 0; k < STREAM; k++) { const t = k / (STREAM - 1), u = 1 - t; P.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(M, 2 * u * t).addScaledVector(B, t * t); lp2.push(P.x, P.y, P.z); lw.push(wa[0] * u + wb[0] * t, wa[1] * u + wb[1] * t, wa[2] * u + wb[2] * t); ll.push(t, sec[a[0]], sec[b[0]], phase); le.push(a[1], b[1]); } }
    for (const [name, arr, size] of [['position', lp2, 3], ['aP', lw, 3], ['aL', ll, 4], ['aE', le, 2]]) linkGeo.setAttribute(name, new THREE.Float32BufferAttribute(arr, size));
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
  const NR = routes.length; routes.push(...tracts);
  const CR = 60; for (let i = 0; i < CR; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * (i % 3 ? 0.0068 : 0.0145); routes.push([{ getPoint: (f) => { const p = spine.getPoint(f), w = 1 + 0.35 * Math.sin(f * 60 + a), thin = Math.min(1, (1 - f) * 6 + 0.1); return p.set(p.x + Math.cos(a) * d * w * thin * 1.3, p.y, p.z + Math.sin(a) * d * w * thin); } }, 0]); }
  const tex = new Float32Array(PATH * routes.length * 4); routes.forEach(([path, g], k) => { for (let i = 0; i < PATH; i++) { const p = path.getPoint(i / (PATH - 1)); tex.set([p.x, p.y, p.z, g], (k * PATH + i) * 4); } });
  const pathTex = new THREE.DataTexture(tex, PATH, routes.length, THREE.RGBAFormat, THREE.FloatType); pathTex.needsUpdate = true; NU.uPath = { value: pathTex }; NU.uDpr = U.uDpr;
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
        vec3 c = tract ? mix(uCol[sA], uCol[sB], t) : cord ? mix(from, vec3(1.0, 0.97, 0.92), uDark * (0.02 + 0.30 * spark)) : mix(uCol[6], uPal[g] * 1.15, smoothstep(0.04, 0.45, t)); c = mix(c, vec3(1.0), 0.10 * pulse * uDark);
        float al = mix(0.8, 1.0, uDark) * (tract ? 1.0 : uShow) * lit * (tract ? (0.05 + 0.34 * r2 * r2) : cord ? (0.10 + 0.42 * r2 * r2) * mix(1.0, 0.35 + 0.9 * uSel[7], uAny) : (0.28 + 0.60 * r2 * r2) * (1.0 - 0.55 * t)) * (0.7 + 0.9 * pulse) + spark * 0.45 * (tract ? 0.6 : uShow) * lit + w * 1.2;
        al *= mix(0.40, 1.0, uNear); al *= smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.9, t); vC = vec4(c, min(al, 1.2)); gl_PointSize = al < 0.01 ? 0.0 : clamp(uPx * (0.00045 + 0.00060 * r2 * r2 + 0.0006 * spark), uDpr * 1.1, 7.0); }`,
    fragmentShader: `uniform float uDark; varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.35, r) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb * a, min(a, 1.0) * (1.0 - uDark));
        #include <colorspace_fragment>
      }` })); flow.renderOrder = 3; flow.frustumCulled = false;

  // The head at night: the same dust, thin, gathered where the outline turns away from you. By day the body's own ink
  // outline draws it.
  const skullGeo = new THREE.BufferGeometry(); let skullOf = null;
  const setHead = (body) => { if (skullOf === body || !body.getAttribute?.('aHead')) return; skullOf = body; const hp = body.getAttribute('position'), hn = body.getAttribute('normal'), hh = body.getAttribute('aHead'), ix = body.index, n3 = (ix ? ix.count : hp.count) / 3, at = (i) => (ix ? ix.getX(i) : i), tri = [], cum = []; const edges = new Map(), keyOf = (i) => `${Math.round(hp.getX(i) * 4e3)},${Math.round(hp.getY(i) * 4e3)},${Math.round(hp.getZ(i) * 4e3)}`;
    let sum = 0; const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], x = new THREE.Vector3(), y = new THREE.Vector3();
    for (let i = 0; i < n3; i++) { const id = [at(i * 3), at(i * 3 + 1), at(i * 3 + 2)]; if (hh.getX(id[0]) < 0.5) continue; id.forEach((q, k) => v[k].fromBufferAttribute(hp, q)); if ((v[0].y + v[1].y + v[2].y) / 3 < 0.66) continue; sum += x.subVectors(v[1], v[0]).cross(y.subVectors(v[2], v[0])).length(); tri.push(id); cum.push(sum);
      const ks = id.map(keyOf); for (let e2 = 0; e2 < 3; e2++) { const [ka, kb] = [ks[e2], ks[(e2 + 1) % 3]].sort(), k2 = `${ka}|${kb}`; edges.set(k2, edges.has(k2) ? null : id[e2]); } }
    const rimAt = [...edges.values()].filter((q) => q !== null && hp.getY(q) < 0.77).map((q) => [hp.getX(q), hp.getY(q), hp.getZ(q)]); /* where the head ends at the neck: the dust thins out before it, so no cut line shows */
    const N = 42000, p = new Float32Array(N * 3), n = new Float32Array(N * 3), a = new Float32Array(N), f4 = new Float32Array(N).fill(1); let k = 0;
    const turn = shuffle(N); for (let i0 = 0; i0 < N; i0++) { const i = turn[i0], want = (i0 + rnd()) / N * sum; while (k < tri.length - 1 && cum[k] < want) k++; let u = rnd(), w = rnd(); if (u + w > 1) { u = 1 - u; w = 1 - w; } const [A1, B1, C1] = tri[k]; for (let q = 0; q < 3; q++) { const g3 = (at2) => at2.getComponent(A1, q) + (at2.getComponent(B1, q) - at2.getComponent(A1, q)) * u + (at2.getComponent(C1, q) - at2.getComponent(A1, q)) * w; p[i * 3 + q] = g3(hp); n[i * 3 + q] = g3(hn); } a[i] = rnd(); if (p[i * 3 + 1] < 0.79) { let near = 1; for (const [x3, y3, z3] of rimAt) near = Math.min(near, (p[i * 3] - x3) ** 2 + (p[i * 3 + 1] - y3) ** 2 + (p[i * 3 + 2] - z3) ** 2); f4[i] = Math.min(1, Math.max(0, (Math.sqrt(near) - 0.004) / 0.03)); } }
    skullGeo.setAttribute('aF', new THREE.BufferAttribute(f4, 1)); skullGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); skullGeo.setAttribute('normal', new THREE.BufferAttribute(n, 3)); skullGeo.setAttribute('aR', new THREE.BufferAttribute(a, 1)); };
  const glass = new THREE.Points(skullGeo, new THREE.ShaderMaterial({ uniforms: U, ...GLOW, depthWrite: false, depthTest: false,
    vertexShader: `uniform float uDark, uPx, uTime, uDpr, uFine, uNear; attribute float aR, aF; varying float vA; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vec3 n = normalize(normalMatrix * normal); float side = max(0.0, 1.0 - abs(n.z)), r2 = fract(aR * 71.3), front = step(0.0, n.z);
        vA = uDark * mix(0.55, 1.0, uFine) * mix(0.07, 1.0, uNear) * (0.02 + 0.08 * pow(side, 2.0) + 0.46 * pow(side, 7.0)) * (0.35 + 0.65 * r2) * mix(0.25, 1.0, front) * smoothstep(0.66, 0.70, position.y) * aF * (0.85 + 0.15 * sin(uTime + aR * 50.0)); gl_PointSize = vA < 0.012 ? 0.0 : clamp(uPx * (0.0005 + 0.0004 * r2), uDpr * 1.0, 5.0); }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vA * smoothstep(1.0, 0.4, r); if (a < 0.005) discard; gl_FragColor = vec4(vec3(0.90, 0.93, 1.0) * a, 0.0);
        #include <colorspace_fragment>
      }` })); glass.renderOrder = 6; glass.frustumCulled = false;

  const parts = [mesh, shell, grain, beads, cord, nerves, sparks, glass, haze, flow, glow, links];
  /* how many grains: as many as the size on screen can show (share 0 to 1) */
  const crowd = (share) => { dots.setDrawRange(0, Math.round(G * share)); skullGeo.setDrawRange(0, Math.round(42000 * Math.max(0.4, share))); flowGeo.setDrawRange(0, Math.round(F * share)); };
  return { parts, mesh, shell, grain, beads, links, cord, nerves, sparks, glass, haze, flow, glow, BU, beadIds: () => beadIds, setHead, crowd, U, NU, centre, setNotes, recolour, tone(dark) { for (let i = 0; i < 8; i++) col[i].copy(day[i]).lerp(night[i], dark); },
    dispose() { for (const p of parts) { p.material.dispose(); p.geometry.dispose(); } pathTex.dispose(); } };
}

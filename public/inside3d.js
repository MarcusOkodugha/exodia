// The brain seen from inside (js/29-inside.js holds the phone, the finger and the names). It draws the same dust, notes,
// lines and streams as brain3d.js, from the same points on the same places; only the eye stands in the middle of them.
//
// The picture is very wide: about 100 degrees across a phone and nearly everything from floor to ceiling, bent like the
// inside of a ball (a stereographic picture), so a small turn shows a lot and a round dot stays round out to the edges.
import { EMPTY, TRIP, BLAST, LAMP, CLEAR, makeClear, makeRim, rimOf } from '/brain3d.js';
export const EYE = [0, 0.812, -0.012];
const WIDE = Math.tan(100 / 4 * Math.PI / 180); // half of the shorter side of the screen, on that ball

const SEE = `uniform mat3 uLook; uniform vec3 uAt; uniform vec2 uView; uniform float uLift; uniform float uGrain; float far;
  vec4 see(vec3 p){ vec3 v = uLook * (p - uAt); far = max(length(v), 0.0005); v /= far; if (v.z > 0.42) return vec4(9.0, 9.0, 9.0, 1.0); return vec4(v.xy / (1.0 - v.z) * uView + vec2(0.0, uLift), 0.0, 1.0); }`;
const PARIS = `float paris(float r, float how, float time){ if (how < 0.004) return 0.0; float q = fract(r * 311.7), tick = time * (5.0 + 4.0 * q) + q * 97.0, n = floor(tick); return how * step(0.91, fract(sin(n * 12.9898 + r * 4375.85) * 43758.5453)) * exp(-4.0 * fract(tick)); }`;
const ROUND = `varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vC.a * smoothstep(1.0, 0.35, r); if (a < 0.008) discard; gl_FragColor = vec4(vC.rgb, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, 1.0); }`;

export function makeInside(THREE, made, canvas, room) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  renderer.setClearColor(new THREE.Color(room), 1);
  const scene = new THREE.Scene(), camera = new THREE.Camera(), clear = makeClear(THREE);
  const U = { uLook: { value: new THREE.Matrix3() }, uAt: { value: new THREE.Vector3(...EYE) }, uView: { value: new THREE.Vector2(1, 1) }, uLift: { value: 0 }, uTime: { value: 0 }, uDpr: { value: 1 }, uGrain: { value: 1 }, uCol: made.U.uCol, uSel: { value: new Array(9).fill(0) }, uFull: made.U.uFull, uAny: { value: 0 }, uParis: { value: new Array(9).fill(0) }, uPick: { value: -1 }, uLive: { value: -1 }, uGo: made.BU.uGo, uGoE: made.BU.uGoE, uGoK: made.BU.uGoK, uLamp: made.U.uLamp, uPath: made.NU.uPath, ...clear.uniforms };
  const LIGHT = { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false, depthTest: false };
  const share = (from, names) => { const geometry = new THREE.BufferGeometry(); for (const name of names) geometry.setAttribute(name, from.getAttribute(name)); return geometry; };
  const add = (geometry, vertexShader, fragmentShader, order) => { const points = new THREE.Points(geometry, new THREE.ShaderMaterial({ uniforms: U, ...LIGHT, vertexShader, fragmentShader })); points.frustumCulled = false; points.renderOrder = order; scene.add(points); return points; };

  // The dust, near dots larger than far ones. What you come close to thins out before it is in your face.
  const dust = share(made.grain.geometry, ['position', 'aR', 'aO']);
  add(dust, `${SEE} ${PARIS} ${LAMP} ${CLEAR} uniform vec3 uCol[9]; uniform float uSel[9], uFull[9], uParis[9], uAny, uTime, uDpr; attribute float aR, aO; varying vec4 vC;
    void main(){ int code = int(aR), kind = code / 16, s = code - kind * 16; float r1 = fract(aR) / 0.98, r2 = fract(r1 * 91.7), r3 = fract(r1 * 437.3); gl_Position = see(position);
      float sel = uSel[s], big = r2 * r2 * r2 * r2, star = step(0.985, r3), thread = kind == 2 ? 1.0 : 0.0, shore = kind == 1 ? 1.0 : 0.0, high = smoothstep(0.36, 0.85, aO), glint = paris(r1, uParis[s], uTime), near = 0.066 / far;
      float along = 0.5 + 0.5 * sin(uTime * 1.1 - position.z * 74.0 + position.y * 52.0 + 2.0 * sin(position.x * 46.0 + uTime * 0.31)), wave = along * along * along * along;
      float flash = 0.5 + 0.5 * sin(uTime * (1.1 + 2.3 * r2) + r1 * 628.0); flash *= flash; flash *= flash; flash *= flash; flash *= flash; flash *= step(0.62 - 0.35 * sel, r3);
      vec3 c = uCol[s]; float grey = dot(c, vec3(0.30, 0.55, 0.15)); c = max(vec3(0.0), grey + (c - grey) * 1.35);
      float a = (mix(0.26, 0.80, high) + 0.36 * big + 0.2 * shore + thread * (0.12 + 0.8 * wave) + 0.35 * wave * high + 0.5 * star) * (1.0 + 0.7 * sel) + flash * 0.9;
      a *= mix(${EMPTY}, 1.0, max(uFull[s], sel)); /* nothing in it yet */
      a *= mix(1.0, mix(0.30, 1.0, sel), uAny) * smoothstep(0.006, 0.026, far) * mix(0.55, 1.0, clamp(near, 0.0, 1.0)); a = a * (1.0 - 0.28 * uParis[s]) + 3.0 * glint; float near2 = lamp(position); float air = airy(gl_Position, r2); a = (a + 1.2 * near2) * air;
      vC = vec4(mix(c, vec3(1.0, 0.98, 0.95), min(0.95, 0.04 + 0.16 * wave * high + 0.3 * thread * wave + 0.4 * star + 0.85 * flash + 1.6 * glint) * air), clamp(a, 0.0, 1.0));
      gl_PointSize = clamp(uDpr * uGrain * ((1.25 + 0.9 * r2 + 2.3 * big + 1.1 * star + 1.2 * flash) * clamp(near, 0.55, 2.4) * (1.0 + 0.2 * sel) + glint * (3.0 + 4.6 * r2)) * (s == 7 ? 1.0 + 0.35 * sel : 1.0), uDpr, uDpr * uGrain * 11.0); }`, ROUND, 2);

  // The soft glow each part has around it.
  add(share(made.haze.geometry, ['position', 'aR']), `${SEE} ${CLEAR} uniform vec3 uCol[9]; uniform float uSel[9], uFull[9], uAny, uTime, uDpr; attribute float aR; varying vec4 vC;
    void main(){ int s = int(aR); float r1 = fract(aR); gl_Position = see(position); vC = vec4(uCol[s], (0.030 + 0.014 * sin(uTime * 0.5 + r1 * 40.0)) * mix(0.2, 1.0, max(uFull[s], uSel[s])) * mix(1.0, mix(0.2, s == 7 ? 3.2 : 1.6, uSel[s]), uAny) * smoothstep(0.012, 0.04, far) * airy(gl_Position, r1)); gl_PointSize = clamp(uDpr * (4.6 + 3.0 * r1) / far, 8.0, 190.0 * uDpr); }`,
  `varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = (exp(-r * r * 3.2) - 0.04) * vC.a; if (a < 0.0) discard; gl_FragColor = vec4(vC.rgb, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, 1.0); }`, 1);

  // Thought on its way from part to part, right past you, and down the cord under your feet.
  add(share(made.flow.geometry, ['position', 'aT', 'aR']), `${SEE} ${PARIS} ${CLEAR} uniform sampler2D uPath; uniform vec3 uCol[9]; uniform float uSel[9], uParis[9], uAny, uTime, uDpr; attribute float aT, aR; varying vec4 vC;
    void main(){ int k = int(position.x + 0.5); float last = float(textureSize(uPath, 0).x - 1), r2 = fract(aR * 53.3), t = fract(aT + uTime * (0.012 + 0.022 * r2)), f = t * last; int i = int(f); vec4 a = texelFetch(uPath, ivec2(i, k), 0), b = texelFetch(uPath, ivec2(min(i + 1, int(last)), k), 0); int g = int(a.w + 0.5); bool cord = g == 0;
      vC = vec4(0.0); gl_PointSize = 0.0; gl_Position = vec4(9.0, 9.0, 9.0, 1.0); if (g > 0 && g < 20) return; /* the nerves out in the body are not in here */
      vec3 p = mix(a.xyz, b.xyz, f - float(i)) + vec3(position.y, position.z, fract(aR * 17.0) - 0.5) * (cord ? 0.0008 : 0.0022 + 0.004 * t); gl_Position = see(p);
      int one = cord ? 6 : (g - 20) / 16, two = cord ? 6 : (g - 20) - one * 16; float mine = max(uSel[one], uSel[two]), spark = step(0.97, r2), pulse = exp(-pow((t - fract(uTime * 0.16) * 1.5 + 0.25) / 0.09, 2.0)), glint = cord ? paris(aR, uParis[6], uTime) : 0.0;
      float rises = cord ? 1.0 - smoothstep(0.10, 0.17, t) : 0.0; /* the first stretch, in the cerebellum (ROOT in brain3d.js): brighter, so you see where the cord comes from */
      float al = (cord ? mix(0.10 + 0.4 * r2 * r2, 0.45 + 0.4 * r2, rises) : 0.34 * step(0.55, r2)) * mix(1.0, 0.2 + mine, uAny) * (0.7 + 0.9 * pulse) + 0.5 * spark; al *= smoothstep(0.0, 0.04, t) * smoothstep(1.0, 0.9, t) * smoothstep(0.004, 0.022, far); al = (al + glint) * airy(gl_Position, r2);
      vC = vec4(mix(mix(uCol[one], uCol[two], t), vec3(1.0, 0.98, 0.95), min(1.0, 0.12 + 0.35 * spark + 1.5 * glint)), min(al, 1.0)); gl_PointSize = al < 0.01 ? 0.0 : clamp(uDpr * uGrain * ((0.9 + 0.7 * r2 + 0.9 * spark + 0.9 * rises) * clamp(0.05 / far, 0.6, 2.6) + glint * (1.6 + 2.4 * r2)), uDpr, uDpr * uGrain * 7.0); }`, ROUND, 3);

  // The lines between notes that belong together, and a dot for every note: the very ones the brain has from outside.
  add(made.links.geometry, `${SEE} ${CLEAR} uniform vec3 uCol[9]; uniform float uTime, uDpr, uPick, uLive, uGo, uGoK; uniform vec2 uGoE; attribute vec4 aL; attribute vec2 aE; varying vec4 vC;
    void main(){ float t = aL.x; gl_Position = see(position); float mine = max(max(1.0 - step(0.5, abs(aE.x - uPick)), 1.0 - step(0.5, abs(aE.y - uPick))), max(1.0 - step(0.5, abs(aE.x - uLive)), 1.0 - step(0.5, abs(aE.y - uLive)))), pulse = exp(-pow((t - fract(uTime * 0.28 + aL.w) * 1.4 + 0.2) / 0.07, 2.0));
      float a = mix(uPick < -0.5 && uLive < -0.5 ? 0.75 : 0.2, 1.25, mine) * (0.55 + 1.3 * pulse) * smoothstep(0.006, 0.02, far); ${TRIP} a = (a + comet + tail + 0.5 * road) * airy(gl_Position, 0.5); vC = vec4(mix(mix(uCol[int(aL.y + 0.5)], uCol[int(aL.z + 0.5)], smoothstep(0.25, 0.75, t)), vec3(1.0, 0.97, 0.93), min(1.0, 0.18 + 0.4 * pulse + comet + 0.35 * tail)), clamp(a, 0.0, 1.0)); gl_PointSize = uDpr * (3.0 + 4.6 * mine + 1.3 * pulse + 13.0 * comet + 8.0 * tail + 1.6 * road) * clamp(0.05 / far, 0.7, 2.0); }`, ROUND, 7);
  add(made.blast.geometry, `${SEE} ${BLAST} uniform vec3 uCol[9]; uniform float uDpr; varying vec4 vC;
    void main(){ gl_Position = see(blast(position)); vec3 c = mix(uCol[int(aP.x + 0.5)], uCol[int(aP.y + 0.5)], smoothstep(0.25, 0.75, aB.x)); float a = clamp(blastOn, 0.0, 1.0) * smoothstep(0.006, 0.02, far); vC = vec4(mix(c, vec3(1.0, 0.985, 0.955), min(1.0, blastWhite)), a);
      gl_PointSize = a < 0.01 ? 0.0 : blastBig * uDpr * clamp(0.07 / far, 0.7, 2.2); }`, `varying vec4 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = vC.a * (exp(-r * r * 3.4) - 0.033); if (a < 0.004) discard; gl_FragColor = vec4(vC.rgb, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, 1.0); }`, 7);
  add(made.beads.geometry, `${SEE} ${CLEAR} uniform vec3 uCol[9]; uniform float uSel[9], uAny, uTime, uDpr, uPick, uLive; attribute float aS, aI; varying vec4 vC; varying float vP;
    void main(){ int s = int(aS + 0.5); vP = max(1.0 - step(0.5, abs(aI - uPick)), 1.0 - step(0.5, abs(aI - uLive))); gl_Position = see(position); vC = vec4(uCol[s], max(mix(1.0, mix(0.4, 1.0, uSel[s]), uAny), vP) * airyDot(gl_Position)); gl_PointSize = uDpr * 23.0 * clamp(0.066 / far, 0.8, 2.0) * (1.0 + 0.6 * vP) * (1.0 + vP * 0.14 * sin(uTime * 4.0)); }`,
  `varying vec4 vC; varying float vP; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float core = smoothstep(0.36, 0.27, r), glow = exp(-r * r * 3.6) - 0.028; if (glow < 0.0) discard; float ring = vP * smoothstep(0.60, 0.66, r) * (1.0 - smoothstep(0.76, 0.82, r)), a = max(max(core, ring), glow * 0.95) * vC.a; gl_FragColor = vec4(mix(vC.rgb, vec3(1.0, 0.985, 0.955), max(core, ring)), 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, 1.0); }`, 8);

  // The line round the part you are at, the same as outside.
  const rim = makeRim(THREE, { pieces: made.rimPieces, uniforms: { uLook: U.uLook, uAt: U.uAt, uView: U.uView, uLift: U.uLift, uGrain: U.uGrain }, see: SEE.replace('v.z > 0.42', 'v.z > 0.9') /* a triangle over the edge of the picture stays whole */, add: true, calm: 6, fine: 2, clear });
  let wide = 1, high = 1, whole = 1, zoom = 1, lift = 0, scale = 1;
  const frame = () => { scale = whole * zoom; U.uView.value.set(scale / (wide / 2), scale / (high / 2)); U.uLift.value = lift / (high / 2); };
  const look = new Float32Array(9), at = EYE.slice();
  const dots = dust.getAttribute('position').count;
  return {
    size(w, h, dpr) { wide = w; high = h; whole = Math.min(w, h) / 2 / WIDE; U.uDpr.value = dpr; U.uGrain.value = Math.max(1, Math.min(1.8, whole / 480)); frame(); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); },
    // Where you look: turn (0 is the brain's own front, further is clockwise seen from above), up and roll, in radians.
    aim(turn, up, roll, eye) {
      const st = Math.sin(turn), ct = Math.cos(turn), su = Math.sin(up), cu = Math.cos(up), cr = Math.cos(roll), sr = Math.sin(roll);
      const f = [-st * cu, su, ct * cu], r0 = [-ct, 0, -st], u0 = [st * su, cu, -ct * su], r = r0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - r0[i] * sr);
      look.set([...r, ...u, -f[0], -f[1], -f[2]]); at[0] = eye[0]; at[1] = eye[1]; at[2] = eye[2];
      U.uLook.value.set(...look); U.uAt.value.set(...eye);
    },
    // How much of the brain fits (1 is as it always was, less is more of it) and how far over the middle of the screen you look, in px.
    frame(z, up) { if (z === zoom && up === lift) return; zoom = z; lift = up; frame(); }, get whole() { return whole; },
    // Where a point is on the screen, and how far from the middle of what you see (0) towards behind you (1).
    spot(x, y, z) {
      const a = x - at[0], b = y - at[1], c = z - at[2], far = Math.hypot(a, b, c) || 1, vx = (look[0] * a + look[1] * b + look[2] * c) / far, vy = (look[3] * a + look[4] * b + look[5] * c) / far, vz = (look[6] * a + look[7] * b + look[8] * c) / far;
      return vz > 0.42 ? null : { x: wide / 2 + vx / (1 - vz) * scale, y: high / 2 - lift - vy / (1 - vz) * scale, off: (1 + vz) / 2, far };
    },
    // Where words stand, and the list: there the dust goes out (makeClear in brain3d.js).
    clear: (now, areas, at) => clear.step(wide, high, now, areas, at),
    draw(time) { U.uTime.value = time; renderer.render(scene, camera); const { part, power } = rimOf(U.uSel.value); rim.draw(renderer, camera, { part, power, tone: U.uCol.value[part], wide, high, px: U.uDpr.value, view: [U.uLook.value, U.uAt.value, U.uView.value, U.uLift.value] }); },
    ready: () => Promise.all([renderer.compileAsync(scene, camera), rim.ready(renderer, camera)]),
    lost: () => renderer.getContext().isContextLost(), crowd(part) { dust.setDrawRange(0, Math.round(dots * part)); }, U,
  };
}

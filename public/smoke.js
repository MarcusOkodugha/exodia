// The smoke on the way into the brain and out again, drawn live in its own worker, so it never waits for the rest of
// Exodia. Darkness is born in the middle and grows out in all directions, in uneven arms that turn slowly, like ink in water;
// then it opens the same way, from the middle out (Marcus, 22 Dec: natural, never a curtain or a straight edge). Gets { canvas } once, then { way: 'close' or 'lift', ms, from (when it began, by the page's clock), flow (where its drift is), top (how much it covers the page's top edge, step by step: the bar on top of the phone follows the same list), wide, high, room, light }; says { ok } when it can draw.
let gl = null, at = {}, go = null, flow = 0; /* the sum below is also in js/21-brain.js (smokeAtTop), for the bar on top: change both */
const VERT = 'attribute vec2 a; varying vec2 v; void main() { v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }';
const FRAG = `precision highp float;
varying vec2 v; uniform vec2 uSize; uniform float uGo, uFlow, uOpen, uTop; uniform vec3 uRoom, uLight;
vec2 lean(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return 0.5 + 0.62 * mix(mix(dot(lean(i), f), dot(lean(i + vec2(1, 0)), f - vec2(1, 0)), u.x), mix(dot(lean(i + vec2(0, 1)), f - vec2(0, 1)), dot(lean(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y); }
float cloud(vec2 p) { float n = 0.0, k = 0.52; for (int i = 0; i < 4; i++) { n += k * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; k *= 0.5; } return n; }
/* A bank of smoke: x is how thick, y its folds. */
vec2 bank(vec2 p) {
  vec2 w = vec2(cloud(p + uFlow * 0.35), cloud(p * 1.1 + vec2(5.2, 1.3) - uFlow * 0.28));
  return vec2(smoothstep(0.24, 0.74, cloud(p + 3.2 * (w - 0.5) + uFlow * 0.22)), w.x);
}
void main() {
  /* How far from the middle, 0 to 1 in the corners: between a circle and the shape of the screen, so it reaches every side together. */
  vec2 px = (v - 0.5) * uSize; float far = mix(length(px) / (0.5 * length(uSize)), length(v * 2.0 - 1.0) / 1.4142, 0.5);
  /* It turns a little, more in the middle, and comes towards you as it grows. */
  float a = (1.0 - far) * 0.8 + uFlow * 0.16; vec2 p = mat2(cos(a), sin(a), -sin(a), cos(a)) * px / (118.0 * max(1.0, sqrt(min(uSize.x, uSize.y) / 430.0)) * (0.72 + 0.55 * uGo));
  vec2 b = bank(p + 11.0);
  float arms = cloud(p * 0.42 + vec2(uFlow * 0.2, 3.7)); /* a few large ones reach out first */
  float d = uGo * 3.9 - far * 1.55 - (1.0 - b.x) * 1.05 - (0.72 - arms) * 1.9 * smoothstep(0.02, 0.4, far + uGo * 0.3) + 0.10;
  if (uOpen > 0.5) d = 1.0 - d; /* and it opens from the middle out */
  float thick = smoothstep(0.0, 1.05, d); thick *= thick * (3.0 - 2.0 * thick);
  float edge = 1.0 - smoothstep(0.0, 84.0, (1.0 - v.y) * uSize.y); edge *= edge; thick = mix(thick, uTop, edge); /* right under the bar it is as dark as the bar */
  float fold = smoothstep(0.42, 0.72, b.y) * smoothstep(0.02, 0.4, d) * (1.0 - smoothstep(0.5, 1.5, d)) * (1.0 - edge);
  gl_FragColor = vec4(mix(uRoom, uLight, 0.16 * fold) * thick, thick);
}`;
const start = (canvas) => {
  gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return false;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const one = gl.createShader(kind); gl.shaderSource(one, text); gl.compileShader(one); gl.attachShader(program, one); }
  gl.bindAttribLocation(program, 0, 'a'); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const name of ['uSize', 'uGo', 'uFlow', 'uOpen', 'uTop', 'uRoom', 'uLight']) at[name] = gl.getUniformLocation(program, name);
  return true;
};
const next = self.requestAnimationFrame ? (run) => self.requestAnimationFrame(run) : (run) => setTimeout(() => run(performance.now()), 16);
const draw = (cover, open = 0, top = 0) => { gl.uniform1f(at.uTop, top); gl.uniform1f(at.uGo, cover); gl.uniform1f(at.uOpen, open); gl.uniform1f(at.uFlow, flow); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const frame = () => {
  if (!go) return;
  const now = performance.now(), t = Math.min(1, Math.max(0, (now - go.from) / go.ms));
  const lift = go.way === 'lift';
  flow = go.flow + t * go.ms / 1000 * 1.1;
  const { top } = go, step = t * (top.length - 1), i = Math.min(top.length - 2, Math.floor(step)), cover = top[i] + (top[i + 1] - top[i]) * (step - i);
  if (lift) draw(0.22 + 0.72 * t ** 1.1, 1, cover); else draw(0.20 + 0.78 * t ** 1.25, 0, cover);
  if (t < 1) { next(frame); return; }
  go = null; /* closed: it stands still behind the dark; lifted: nothing left of it */
};
self.onmessage = ({ data }) => {
  if (data.canvas) { let ok = false; try { ok = start(data.canvas); if (ok) { gl.uniform2f(at.uSize, 1, 1); draw(0); } } catch { /* the plain dark does it */ } self.postMessage({ ok });
    data.canvas.addEventListener('webglcontextlost', () => self.postMessage({ ok: false, lost: true })); return; } /* the page makes a new one at once */
  if (!gl || gl.isContextLost()) { self.postMessage({ ok: false, lost: true }); return; }
  const { wide, high, room, light } = data, k = Math.min(0.6, Math.sqrt(170000 / (wide * high))), w = Math.round(wide * k), h = Math.round(high * k);
  if (gl.canvas.width !== w || gl.canvas.height !== h) { gl.canvas.width = w; gl.canvas.height = h; gl.viewport(0, 0, w, h); }
  gl.uniform2f(at.uSize, wide, high); gl.uniform3fv(at.uRoom, room); gl.uniform3fv(at.uLight, light);
  const running = Boolean(go);
  /* a worker made after the computer slept can count from another moment than the page: then it begins now, or it would be over before it is seen */
  const now = performance.now(), told = data.from - performance.timeOrigin, from = told > now + 20 || told < now - 200 ? now : told;
  go = { way: data.way, ms: data.ms, flow: data.flow, top: data.top, from };
  if (!running) frame();
};

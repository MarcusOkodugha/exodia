// The smoke on the way into the brain and out again, drawn live in its own worker, so it never waits for the rest of
// Exodia. It creeps in from the sides along a torn edge that keeps moving, the centre goes last, and it draws back the
// same way. Gets { canvas } once, then { way: 'close' or 'lift', ms, wide, high, room, light }; says { ok } when it can draw.
let gl = null, at = {}, go = null, flow = 0, was = 0;
const VERT = 'attribute vec2 a; varying vec2 v; void main() { v = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }';
const FRAG = `precision highp float;
varying vec2 v; uniform vec2 uSize; uniform float uGo, uFlow; uniform vec3 uRoom, uLight;
vec2 lean(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy) * 2.0 - 1.0; }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return 0.5 + 0.62 * mix(mix(dot(lean(i), f), dot(lean(i + vec2(1, 0)), f - vec2(1, 0)), u.x), mix(dot(lean(i + vec2(0, 1)), f - vec2(0, 1)), dot(lean(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y); }
float cloud(vec2 p) { float n = 0.0, k = 0.52; for (int i = 0; i < 4; i++) { n += k * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; k *= 0.5; } return n; }
/* One bank of smoke: x is how thick, y its folds. */
vec2 bank(vec2 p) {
  vec2 w = vec2(cloud(p + uFlow * 0.35), cloud(p * 1.1 + vec2(5.2, 1.3) - uFlow * 0.28));
  float n = cloud(p * vec2(0.9, 1.25) + 3.0 * (w - 0.5) + vec2(0.0, uFlow * 0.4));
  return vec2(smoothstep(0.24, 0.74, n), w.x);
}
void main() {
  vec2 p = v * uSize / 135.0, c = v * 2.0 - 1.0;
  float side = smoothstep(0.38, 0.62, v.x);
  vec2 b = mix(bank(p - vec2(uFlow * 1.3, 0.0)), bank(p + vec2(uFlow * 1.3, 9.0)), side);
  float far = 1.0 - min(1.0, sqrt(c.x * c.x + 0.16 * c.y * c.y));
  float d = uGo * 3.5 - far * 1.3 - (1.0 - b.x) * 1.3 - 0.02;
  float thick = smoothstep(0.0, 0.9, d); thick *= thick * (3.0 - 2.0 * thick);
  float fold = smoothstep(0.42, 0.72, b.y) * smoothstep(0.02, 0.4, d) * (1.0 - smoothstep(0.5, 1.5, d));
  gl_FragColor = vec4(mix(uRoom, uLight, 0.20 * fold) * thick, thick);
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
  for (const name of ['uSize', 'uGo', 'uFlow', 'uRoom', 'uLight']) at[name] = gl.getUniformLocation(program, name);
  return true;
};
const next = self.requestAnimationFrame ? (run) => self.requestAnimationFrame(run) : (run) => setTimeout(() => run(performance.now()), 16);
const draw = (cover) => { gl.uniform1f(at.uGo, cover); gl.uniform1f(at.uFlow, flow); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const frame = () => {
  if (!go) return;
  const now = performance.now(), t = Math.min(1, (now - go.from) / go.ms), gone = Math.min(50, now - was); was = now;
  const lift = go.way === 'lift';
  flow += gone / 1000 * (lift ? -1 : 1) * (lift ? 0.9 : 1.1);
  draw(lift ? 0.74 - 0.74 * t ** 1.1 : 0.13 + 0.77 * t ** 1.1);
  if (t < 1) { next(frame); return; }
  go = null; /* closed: it stands still behind the dark; lifted: nothing left of it */
};
self.onmessage = ({ data }) => {
  if (data.canvas) { let ok = false; try { ok = start(data.canvas); if (ok) { gl.uniform2f(at.uSize, 1, 1); draw(0); } } catch { /* the plain dark does it */ } self.postMessage({ ok }); return; }
  if (!gl || gl.isContextLost()) { self.postMessage({ ok: false }); return; }
  const { wide, high, room, light } = data, k = Math.min(0.6, Math.sqrt(170000 / (wide * high))), w = Math.round(wide * k), h = Math.round(high * k);
  if (gl.canvas.width !== w || gl.canvas.height !== h) { gl.canvas.width = w; gl.canvas.height = h; gl.viewport(0, 0, w, h); }
  gl.uniform2f(at.uSize, wide, high); gl.uniform3fv(at.uRoom, room); gl.uniform3fv(at.uLight, light);
  if (data.way === 'close') flow = Math.random() * 40;
  const running = Boolean(go);
  was = performance.now(); go = { way: data.way, ms: data.ms, from: was };
  if (!running) frame();
};

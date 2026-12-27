// The moving sand: a song in the brief (js/37-brief.js) moves it. In a worker of its own, so it never waits for the page and the
// page never waits for it. A round plate that rings in one or a few of its own shapes; every grain is thrown where the plate
// moves and walks to where it stands still, so the shapes draw themselves. With { loud, tone } it follows a song: how loud it is throws
// the grains, a beat rings the next shape, a high sound a finer one. Without, the plate changes its tune slowly by itself. Gets { canvas, colours, day } once, then { wide, high, x, y, size, top, clear, still } in pixels of
// the page, { top, clear } alone when the words scroll, and { rest } while
// something lies over it.
//
// besselJ and the walking sand come from https://github.com/evoluteur/cymatics, MIT License:
// Copyright (c) 2026 Olivier Giulieri. Permission is hereby granted, free of charge, to any person obtaining a copy of this
// software and associated documentation files (the "Software"), to deal in the Software without restriction, including
// without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the
// Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above
// copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE
// SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
// OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
// HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
// FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
const besselJ = (n, x) => {
  const half = x / 2;
  let term = half ** n, sum = 0;
  for (let i = 2; i <= n; i++) term /= i;
  for (let k = 0; k < 90; k++) {
    sum += term;
    term *= -(half * half) / ((k + 1) * (k + 1 + n));
    if (Math.abs(term) < 1e-18 * (Math.abs(sum) + 1e-12)) break;
  }
  return sum;
};
/* The plate's shapes: how many times it folds around (n) and where its rim lies free (zeros of the slope), simplest first. */
const FIGURES = [[[4, 2]], [[6, 2], [0, 2]], [[8, 1], [2, 3]], [[6, 3]], [[4, 3], [12, 1]], [[10, 1], [0, 3]], [[2, 4], [8, 2]], [[12, 1], [6, 2]], [[4, 4]], [[8, 2], [0, 4]]];
const GRID = 112, HOLD = 9000, SETTLED = 260;
const slope = (n, x) => (n === 0 ? -besselJ(1, x) : (besselJ(n - 1, x) - besselJ(n + 1, x)) / 2);
const zeroOf = (n, count) => { let x = n === 0 ? 0.5 : 0.3, was = slope(n, x); for (;;) { const now = slope(n, x + 0.05); if (was * now < 0 && --count === 0) return x + 0.05 * was / (was - now); x += 0.05; was = now; } };
const shapes = new Map();
const shapeOf = ([n, count]) => {
  const key = `${n}|${count}`;
  if (shapes.has(key)) return shapes.get(key);
  const zero = zeroOf(n, count), along = Float32Array.from({ length: 401 }, (_, i) => besselJ(n, zero * i / 400 * 1.04)), shape = new Float32Array(GRID * GRID);
  let peak = 0;
  for (let j = 0; j < GRID; j++) for (let i = 0; i < GRID; i++) {
    const x = i / (GRID - 1) * 2 - 1, y = j / (GRID - 1) * 2 - 1, at = Math.min(Math.hypot(x, y) / 1.04, 1) * 400, low = Math.min(399, at | 0);
    const v = (along[low] + (along[low + 1] - along[low]) * (at - low)) * Math.cos(n * Math.atan2(x, y));
    shape[j * GRID + i] = v; peak = Math.max(peak, Math.abs(v));
  }
  for (let k = 0; k < shape.length; k++) shape[k] /= peak;
  shapes.set(key, shape);
  return shape;
};
const wave = new Float32Array(GRID * GRID), from = new Float32Array(GRID * GRID);
let figure = 0, changed = 0, target = null;
const tune = (index, now) => {
  figure = index % FIGURES.length; changed = now; from.set(wave); target = new Float32Array(GRID * GRID);
  FIGURES[figure].forEach((mode, place) => { const shape = shapeOf(mode), much = place ? 0.6 : 1; for (let k = 0; k < target.length; k++) target[k] += much * shape[k]; });
};
/* one shape glides into the next in two seconds; loud then, and quiet once the sand lies */
let song = null; /* { loud, quiet, at }: what is playing right now, and how loud it has been on the whole */
const BEAT_APART = 1500; /* ms: at most this often another shape, so each one gets time to be seen */
const hears = ({ loud, tone }, now) => {
  song ||= { loud: 0, quiet: 0 };
  const jump = loud > song.quiet * 1.22 + 0.03;
  song.loud = loud; song.quiet += (loud - song.quiet) * 0.06; song.at = now;
  if (jump && now - changed > BEAT_APART) { let to = Math.round(Math.min(1, tone) * (FIGURES.length - 1)); if (Math.abs(to - figure) < 2) to = (to + 3 + (now | 0) % 3) % FIGURES.length; tune(to, now); }
};
const ringAt = (now) => {
  const past = now - changed, t = Math.min(1, past / 2000), soft = t * t * (3 - 2 * t);
  if (soft < 1 || !wave.done) { for (let k = 0; k < wave.length; k++) wave[k] = from[k] + (target[k] - from[k]) * soft; wave.done = soft === 1; }
  if (song && now - song.at < 400) return 0.16 + 0.55 * Math.exp(-Math.max(0, past - 300) / 700) + 0.75 * song.loud;
  return 0.3 + 0.7 * Math.exp(-Math.max(0, past - 700) / 2200) + 0.05 * Math.sin(now / 900);
};

const MOST = 26000, ROOM = 9; /* ROOM: grains that fit in one square; more than that and the pile slides outwards */
let grains = MOST;
const gx = new Float32Array(MOST), gy = new Float32Array(MOST), loose = new Float32Array(MOST), spots = new Float32Array(MOST * 2), crowd = new Uint16Array(GRID * GRID);
const bell = () => Math.random() + Math.random() + Math.random() - 1.5;
const drift = Float32Array.from({ length: MOST * 2 }, () => bell() * 0.01);
for (let g = 0; g < MOST; g++) { const r = Math.sqrt(Math.random()) * 0.485, turn = Math.random() * Math.PI * 2; gx[g] = 0.5 + r * Math.cos(turn); gy[g] = 0.5 + r * Math.sin(turn); loose[g] = Math.random() < 0.06 ? 5 : 1; }
const shake = (power) => {
  const cell = GRID - 1;
  crowd.fill(0);
  for (let g = 0; g < grains; g++) crowd[((gy[g] * cell) | 0) * GRID + ((gx[g] * cell) | 0)]++;
  for (let g = 0; g < grains; g++) {
    const fx = gx[g] * cell, fy = gy[g] * cell, i = Math.min(fx | 0, GRID - 2), j = Math.min(fy | 0, GRID - 2), tx = fx - i, ty = fy - j, k = j * GRID + i;
    const a = wave[k], b = wave[k + 1], c = wave[k + GRID], d = wave[k + GRID + 1];
    const v = (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
    const sx = ((b - a) * (1 - ty) + (d - c) * ty) * cell, sy = ((c - a) * (1 - tx) + (d - b) * tx) * cell, steep = Math.sqrt(sx * sx + sy * sy) + 1e-6;
    const drive = Math.min(Math.min(Math.abs(v) / steep, 0.25) / 0.07, 1) * power * (v < 0 ? -0.0065 : 0.0065) / steep;
    const throwing = (0.0009 + 0.011 * Math.min(Math.abs(v), 1)) * power * loose[g] + Math.min(Math.max(crowd[k] - ROOM, 0) * 0.0011, 0.03) * power;
    const x = gx[g] - drive * sx + (Math.random() - 0.5) * throwing, y = gy[g] - drive * sy + (Math.random() - 0.5) * throwing;
    if ((x - 0.5) * (x - 0.5) + (y - 0.5) * (y - 0.5) < 0.235) { gx[g] = x; gy[g] = y; }
  }
};

/* Drawn as points, each in its own colour. Under the words (down to uTop, and from uClear on) the sand steps back. */
const VERT = `attribute vec2 a; attribute vec3 c; uniform vec2 uPage, uAt; uniform float uSize, uGrain, uClear, uTop; varying vec4 v;
void main() { vec2 p = uAt + (a - 0.5) * uSize; gl_Position = vec4(p.x / uPage.x * 2.0 - 1.0, 1.0 - p.y / uPage.y * 2.0, 0.0, 1.0); gl_PointSize = uGrain;
  float much = mix(0.9, 0.2, max(smoothstep(uClear - 90.0, uClear + 30.0, p.y), 1.0 - smoothstep(uTop - 20.0, uTop + 60.0, p.y))); v = vec4(c * much, much); }`;
const FRAG = 'precision mediump float; varying vec4 v; void main() { gl_FragColor = v; }';
let gl = null, at = {}, resting = false, still = false, going = false, last = 0, slow = 0, seen = false;
const start = (canvas, colours) => {
  gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return false;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const one = gl.createShader(kind); gl.shaderSource(one, text); gl.compileShader(one); gl.attachShader(program, one); }
  gl.bindAttribLocation(program, 0, 'a'); gl.bindAttribLocation(program, 1, 'c'); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
  gl.useProgram(program);
  const tints = new Uint8Array(MOST * 4); for (let g = 0; g < MOST; g++) { const n = parseInt(colours[g % colours.length].slice(1), 16); tints.set([n >> 16, (n >> 8) & 255, n & 255, 255], g * 4); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, tints, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.UNSIGNED_BYTE, true, 4, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, spots, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  for (const name of ['uPage', 'uAt', 'uSize', 'uGrain', 'uClear', 'uTop']) at[name] = gl.getUniformLocation(program, name);
  return true;
};
const draw = () => {
  for (let g = 0; g < grains; g++) { spots[g * 2] = gx[g] + drift[g * 2]; spots[g * 2 + 1] = gy[g] + drift[g * 2 + 1]; }
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, grains === MOST ? spots : spots.subarray(0, grains * 2));
  gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, grains);
  if (!seen) { seen = true; self.postMessage({ seen: true }); }
};
const next = self.requestAnimationFrame ? (run) => self.requestAnimationFrame(run) : (run) => setTimeout(() => run(performance.now()), 16);
const frame = () => {
  if (resting || gl.isContextLost()) { going = false; return; }
  const now = performance.now(), gone = Math.min(50, now - last); last = now;
  if (now - changed > HOLD) tune(figure + 1, now);
  shake(Math.min(1, ringAt(now)) * gone / 16.7);
  draw();
  /* a phone that can't keep up gets less sand, never slower sand */
  slow += (performance.now() - now - slow) * 0.05; if (slow > 8 && grains > 8000) { grains = Math.round(grains * 0.75); slow = 4; }
  next(frame);
};
self.onmessage = ({ data }) => {
  if (data.canvas) { let ok = false; try { ok = start(data.canvas, data.colours); } catch { /* the plain dark does it */ } if (!ok) { gl = null; self.postMessage({ ok }); return; } tune(data.day || 0, performance.now()); return; }
  if (!gl) return;
  if ('loud' in data) { hears(data, performance.now()); return; }
  if ('rest' in data) { resting = data.rest; if (!resting && !still && !going) { going = true; last = performance.now(); next(frame); } return; }
  if (data.wide) {
    const k = data.sharp; gl.canvas.width = Math.round(data.wide * k); gl.canvas.height = Math.round(data.high * k); gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.uniform2f(at.uPage, data.wide, data.high); gl.uniform2f(at.uAt, data.x, data.y); gl.uniform1f(at.uSize, data.size); gl.uniform1f(at.uGrain, Math.max(1, Math.round(k * 0.75))); still = data.still;
  }
  gl.uniform1f(at.uClear, data.clear); gl.uniform1f(at.uTop, data.top);
  if (still) { if (!seen) { ringAt(changed + 5000); for (let i = 0; i < SETTLED; i++) shake(0.8 * (1 - i / SETTLED) + 0.1); } draw(); return; }
  if (!going && !resting) { going = true; last = performance.now(); next(frame); }
};

// The moving sand, on a round dark plate that rings in one or a few of its own shapes: every grain is thrown where the plate moves and
// walks to where it stands still, so the shapes draw themselves, and it heaps up there in soft banks. In a worker of its own and on the
// graphics chip, so it never waits for the page and the page never waits for it. Who shows it: sandOn in js/37-brief.js.
// With { loud, bands: [bass, middle, high], tone } it follows a sound: a beat throws the grains off the plate and may ring the next shape, the bass makes
// the shape breathe, a high sound rings a finer one, silence lets it lie. Without, the plate changes its tune slowly by itself, or
// lies still with { follows }. Gets { canvas, colours: [room, plate, edge, four of sand], day, follows } once, then { wide, high, x, y, size, sharp, still }
// in pixels of the page, and { rest } while something lies over it.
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
const FIGURES = [[[2, 2], [0, 2]], [[4, 1], [0, 2]], [[3, 2]], [[4, 2]], [[6, 1], [2, 2]], [[5, 2]], [[6, 2], [0, 2]], [[8, 1], [2, 3]], [[6, 3]], [[4, 3], [12, 1]], [[10, 1], [0, 3]], [[8, 2], [0, 4]]];
const GRID = 112, HOLD = 9000;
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
/* one shape glides into the next in a second and a half */
let song = null, follows = false; /* follows: only what is heard moves the sand; without a sound it lies still */
const BEAT_APART = 1900; /* ms: at most this often another shape, so each one gets time to be seen */
const hears = ({ loud, bands, tone }, now) => {
  song ||= { loud: 0, low: 0, peaks: [0.25, 0.25, 0.25], usual: [0, 0, 0], now: [0, 0, 0], kick: 0, beat: 0, tone: 0.3 };
  /* how strong the bass, the middle and the high are, each beside its own loudest: a soft song moves it as much as a loud one */
  bands.forEach((value, at) => { song.peaks[at] = Math.max(value, song.peaks[at] * 0.9985, 0.14); song.now[at] = value / song.peaks[at]; });
  const rise = Math.max(song.now[0] - song.usual[0], (song.now[1] - song.usual[1]) * 0.8);
  if (rise > 0.17 && loud > 0.04 && now - song.beat > 170) { song.kick = Math.min(1, 0.45 + rise); song.beat = now; }
  song.now.forEach((value, at) => { song.usual[at] += (value - song.usual[at]) * 0.22; });
  song.loud = loud; song.low += (loud - song.low) * 0.03; song.tone += (tone - song.tone) * 0.12; song.at = now;
  if (song.beat === now && now - changed > BEAT_APART) { let to = Math.round(Math.min(1, song.tone * 1.5) * (FIGURES.length - 1)); if (Math.abs(to - figure) < 2) to = (to + 3 + (now | 0) % 3) % FIGURES.length; tune(to, now); }
};
const ringAt = (now, gone) => {
  const past = now - changed, t = Math.min(1, past / 1500), soft = t * t * (3 - 2 * t);
  if (soft < 1 || !wave.done) { for (let k = 0; k < wave.length; k++) wave[k] = from[k] + (target[k] - from[k]) * soft; wave.done = soft === 1; }
  if (song && now - song.at < 400) {
    song.kick *= Math.exp(-gone / 95);
    const heard = Math.min(1, song.loud * 3.2);
    return { power: heard < 0.05 ? 0 : 0.28 + 0.5 * heard + 0.3 * song.now[1] * heard, kick: song.kick * 0.55, breath: 1 - 0.055 * song.now[0] * heard - 0.02 * song.kick, glow: song.kick };
  }
  if (follows) return { power: Math.max(0, 1 - past / 5000), kick: 0, breath: 1, glow: 0 };
  if (past > HOLD) tune(figure + 1, now);
  return { power: 0.35 + 0.65 * Math.exp(-Math.max(0, past - 700) / 2200), kick: 0, breath: 1 + 0.008 * Math.sin(now / 900), glow: 0 };
};

/* ---------- the grains, on the graphics chip ---------- */
// Three pictures a frame: every grain takes its step (STEP, positions in and out of two buffers), all grains fall as specks on a small map
// of how high the sand lies (PILE, softened by SOFT), and the plate and the grains are drawn with light from the upper left on that map.
const MOST = 170000, FEWEST = 14000, MAP = 256;
const NOISE = 'float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }';
const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
const STEP = `${HEAD}in vec2 a; out vec2 b; uniform sampler2D uWave, uPile; uniform float uPower, uKick, uSeed, uSpan, uBreath, uFull; ${NOISE}
float wave(vec2 p) { return texture(uWave, 0.5 + (p - 0.5) * uBreath).r; }
void main() {
  const float E = 0.006; float id = float(gl_VertexID), v = wave(a), hard = abs(v);
  vec2 g = vec2(wave(a + vec2(E, 0)) - wave(a - vec2(E, 0)), wave(a + vec2(0, E)) - wave(a - vec2(0, E))) / (2.0 * E);
  float steep = length(g) + 0.0001, loose = rnd(vec2(id, 7.0)) < 0.018 ? 6.0 : 1.0;
  vec2 walk = -sign(v) * g / steep * min(min(hard / steep, 0.25) / 0.075, 1.0) * 0.0095 * uPower;
  const float T = 1.6 / 256.0; float high = texture(uPile, a).r * uFull;
  vec2 down = vec2(texture(uPile, a - vec2(T, 0)).r - texture(uPile, a + vec2(T, 0)).r, texture(uPile, a - vec2(0, T)).r - texture(uPile, a + vec2(0, T)).r) * uFull;
  vec2 slide = down * min(high, 2.0) * 0.0062 * uPower; float far = length(slide); if (far > 0.008) slide *= 0.008 / far; slide *= 2.0 * rnd(vec2(id * 0.11 + uSeed, uSeed * 5.3));
  float turn = rnd(vec2(id * 0.37 + uSeed, uSeed * 1.7)) * 6.28318, much = rnd(vec2(uSeed * 3.1, id * 0.73 + uSeed));
  float thrown = (0.0016 + 0.0050 * hard) * uPower * loose + uKick * hard * hard * 0.085 * much * much;
  vec2 to = a + (walk + slide) * uSpan + vec2(cos(turn), sin(turn)) * thrown * sqrt(uSpan) * (0.35 + much), c = to - 0.5; float r = length(c);
  b = r > 0.468 ? 0.5 + c / r * (0.468 - 0.02 * much) : to;
}`;
const NONE = `${HEAD}out vec4 o; void main() { o = vec4(0.0); }`;
const PILE = `${HEAD}in vec2 a; uniform float uEach; out float each; void main() { gl_Position = vec4(a * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = 1.0; each = uEach; }`;
const PILED = `${HEAD}in float each; out vec4 o; void main() { o = vec4(each); }`;
const FLAT = `${HEAD}out vec2 p; void main() { p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const SOFT = `${HEAD}in vec2 p; uniform sampler2D uPile; uniform vec2 uWay; out vec4 o; void main() { o = texture(uPile, p) * 0.294 + (texture(uPile, p + uWay * 1.333) + texture(uPile, p - uWay * 1.333)) * 0.353; }`;
/* The plate: a dark round dish with a thin bright edge; the sand's own shadow lies on it, away from the light. */
const PLATE = `${HEAD}in vec2 p; uniform sampler2D uPile; uniform vec2 uPage, uAt; uniform float uSize, uFull, uGlow; uniform vec3 uRoom, uDish, uRim, uSand; out vec4 o; ${NOISE}
void main() {
  vec2 at = (vec2(p.x, 1.0 - p.y) * uPage - uAt) / uSize + 0.5, c = at - 0.5; float r = length(c), px = 1.0 / uSize, in1 = 1.0 - smoothstep(0.484 - px, 0.484 + px, r);
  vec3 dish = mix(uDish, uRoom, smoothstep(0.1, 0.5, r) * 0.75) + uDish * 0.35 * max(0.0, dot(c, vec2(-0.7, -0.7)));
  float near = texture(uPile, at + vec2(-0.010, -0.012)).r * uFull, here = texture(uPile, at).r * uFull;
  dish *= 1.0 - 0.75 * smoothstep(0.05, 1.2, near) * (1.0 - smoothstep(0.2, 1.1, here));
  dish = mix(dish, uSand * 0.55, smoothstep(0.45, 1.3, here));
  float edge = 1.0 - smoothstep(0.0, 1.6 * px, abs(r - 0.484)), lit = 0.30 + 0.45 * pow(max(0.0, dot(c / max(r, 0.001), vec2(-0.64, -0.77))), 2.0) + 0.35 * uGlow;
  float two = (1.0 - smoothstep(0.0, 1.1 * px, abs(r - 0.496))) * 0.4;
  o = vec4(mix(mix(uRoom, dish, in1), uRim, max(edge, two) * lit), 1.0);
}`;
const GRAIN = `${HEAD}in vec2 a; uniform sampler2D uPile; uniform vec2 uPage, uAt; uniform float uSize, uFull, uGrain; uniform vec3 uTints[4]; out vec4 v; ${NOISE}
void main() {
  float id = float(gl_VertexID), one = rnd(vec2(id, 3.0)), two = rnd(vec2(id, 11.0)); vec2 p = uAt + (a - 0.5) * uSize;
  gl_Position = vec4(p.x / uPage.x * 2.0 - 1.0, 1.0 - p.y / uPage.y * 2.0, 0.0, 1.0); gl_PointSize = uGrain * (0.8 + 0.5 * two);
  const float T = 2.0 / 256.0; float high = texture(uPile, a).r * uFull;
  vec2 up = vec2(texture(uPile, a + vec2(T, 0)).r - texture(uPile, a - vec2(T, 0)).r, texture(uPile, a + vec2(0, T)).r - texture(uPile, a - vec2(0, T)).r) * uFull;
  vec3 n = normalize(vec3(-up * 1.5, 1.0)); float light = max(0.0, dot(n, normalize(vec3(-0.55, -0.65, 0.62))));
  vec3 tint = one < 0.62 ? uTints[0] : one < 0.86 ? uTints[1] : one < 0.975 ? uTints[2] : uTints[3];
  float shine = two > 0.992 ? 0.35 : 0.0;
  v = vec4(tint * (0.36 + 0.92 * light + shine) * (0.86 + 0.2 * two), 1.0) * mix(0.6, 1.0, smoothstep(0.0, 0.35, high));
}`;
const GRAINED = `${HEAD}in vec4 v; out vec4 o; void main() { o = v; }`;

let gl = null, kit = null, grains = MOST, turn = 0, resting = false, still = false, going = false, last = 0, slow = 16, frames = 0, seen = false, quiet = 0, early = 45; /* early: the sand gathers in its first shape before your eyes, instead of being waited for */
const start = (canvas, colours) => {
  gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
  if (!gl) return false;
  const make = (vert, frag, out) => {
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const one = gl.createShader(kind); gl.shaderSource(one, text); gl.compileShader(one); if (!gl.getShaderParameter(one, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(one)); gl.attachShader(program, one); }
    gl.bindAttribLocation(program, 0, 'a'); if (out) gl.transformFeedbackVaryings(program, [out], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    const at = {}; for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const { name } = gl.getActiveUniform(program, i); at[name.replace('[0]', '')] = gl.getUniformLocation(program, name); }
    return { program, at };
  };
  const picture = (wide, inner, form, kind) => { const one = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, one); gl.texImage2D(gl.TEXTURE_2D, 0, inner, wide, wide, 0, form, kind, null); for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value); return one; };
  const fine = Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const maps = [0, 1].map(() => { const map = picture(MAP, fine ? gl.RGBA16F : gl.RGBA8, gl.RGBA, fine ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE), to = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0); return { map, to }; });
  const first = new Float32Array(MOST * 2); for (let g = 0; g < MOST; g++) { const r = Math.sqrt(Math.random()) * 0.465, way = Math.random() * Math.PI * 2; first[g * 2] = 0.5 + r * Math.cos(way); first[g * 2 + 1] = 0.5 + r * Math.sin(way); }
  const sides = [0, 1].map(() => { const spots = gl.createBuffer(), set = gl.createVertexArray(); gl.bindVertexArray(set); gl.bindBuffer(gl.ARRAY_BUFFER, spots); gl.bufferData(gl.ARRAY_BUFFER, first, gl.DYNAMIC_COPY); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return { spots, set }; });
  gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, null);
  kit = { fine, maps, sides, wave: picture(GRID, gl.R16F, gl.RED, gl.FLOAT), bare: gl.createVertexArray(), feed: gl.createTransformFeedback(), step: make(STEP, NONE, 'b'), pile: make(PILE, PILED), soft: make(FLAT, SOFT), plate: make(FLAT, PLATE), grain: make(GRAIN, GRAINED) };
  const parts = colours.map((hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }), [room, dish, rim, ...tints] = parts;
  gl.useProgram(kit.plate.program); gl.uniform3fv(kit.plate.at.uRoom, room); gl.uniform3fv(kit.plate.at.uDish, dish); gl.uniform3fv(kit.plate.at.uRim, rim); gl.uniform3fv(kit.plate.at.uSand, tints[0]);
  gl.useProgram(kit.grain.program); gl.uniform3fv(kit.grain.at.uTints, tints.slice(0, 4).flat());
  return true;
};
/* how high the sand lies: 1 is a good thick layer, however many grains this phone moves */
const EACH = 1 / 24, full = () => EACH ** -1 * 6200 / grains;
const heap = () => {
  const { maps, pile, soft, sides, bare } = kit;
  gl.viewport(0, 0, MAP, MAP); gl.bindFramebuffer(gl.FRAMEBUFFER, maps[0].to); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pile.program); gl.uniform1f(pile.at.uEach, EACH); gl.bindVertexArray(sides[turn].set); gl.drawArrays(gl.POINTS, 0, grains); gl.disable(gl.BLEND);
  gl.useProgram(soft.program); gl.bindVertexArray(bare);
  for (const [from, to, way] of [[0, 1, [1.4 / MAP, 0]], [1, 0, [0, 1.4 / MAP]], [0, 1, [2.4 / MAP, 0]], [1, 0, [0, 2.4 / MAP]]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, maps[to].to); gl.bindTexture(gl.TEXTURE_2D, maps[from].map); gl.uniform2fv(soft.at.uWay, way); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
};
const shake = (power, kick, span, breath) => {
  const { step, maps, sides, feed } = kit;
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, kit.wave); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GRID, GRID, gl.RED, gl.FLOAT, wave);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, maps[0].map);
  gl.useProgram(step.program); gl.uniform1i(step.at.uWave, 1); gl.uniform1i(step.at.uPile, 0);
  for (const [name, value] of [['uPower', power], ['uKick', kick], ['uSeed', Math.random() * 97], ['uSpan', span], ['uBreath', breath], ['uFull', full()]]) gl.uniform1f(step.at[name], value);
  gl.bindVertexArray(sides[turn].set); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feed); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, sides[1 - turn].spots);
  gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, grains); gl.endTransformFeedback();
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD);
  turn = 1 - turn; heap();
};
const draw = (glow = 0) => {
  const { plate, grain, maps, sides, bare } = kit;
  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.bindTexture(gl.TEXTURE_2D, maps[0].map);
  gl.useProgram(plate.program); gl.uniform1f(plate.at.uFull, full()); gl.uniform1f(plate.at.uGlow, glow); gl.bindVertexArray(bare); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.useProgram(grain.program); gl.uniform1f(grain.at.uFull, full()); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(sides[turn].set); gl.drawArrays(gl.POINTS, 0, grains); gl.disable(gl.BLEND);
  if (!seen) { seen = true; self.postMessage({ seen: true }); }
};
const next = self.requestAnimationFrame ? (run) => self.requestAnimationFrame(run) : (run) => setTimeout(() => run(performance.now()), 16);
const frame = () => {
  if (resting || gl.isContextLost()) { going = false; return; }
  const now = performance.now(), gone = now - last; last = now;
  const { power, kick, breath, glow } = ringAt(now, Math.min(50, gone));
  /* nothing to hear: the sand lies still and costs nothing */
  quiet = power < 0.02 ? quiet + 1 : 0;
  if (quiet < 3 || early > 0) { shake(Math.max(power, early > 0 ? 0.9 : 0), kick, Math.min(3, gone / 16.7), breath); if (early > 0) { early -= 1; shake(0.9, 0, 1, breath); } draw(glow); }
  /* a phone that can't keep up gets less sand, never slower sand */
  frames += 1; if (quiet < 3) slow += (Math.min(gone, 80) - slow) * 0.08;
  if (frames > (slow > 34 ? 9 : 40) && slow > 20.5 && grains > FEWEST) { grains = Math.max(FEWEST, Math.round(grains * 0.72)); frames = 0; slow = 16; }
  next(frame);
};
self.onmessage = ({ data }) => {
  if (data.canvas) { let ok = false; try { ok = start(data.canvas, data.colours); } catch (why) { self.postMessage({ why: String(why) }); } if (!ok) { gl = null; self.postMessage({ ok }); return; } tune(data.day || 0, performance.now()); follows = Boolean(data.follows); return; }
  if (!gl) return;
  if ('loud' in data) { hears(data, performance.now()); return; }
  if ('follows' in data && !data.wide) { if (follows && !data.follows) quiet = 0; if (!follows && data.follows) changed = performance.now() - 2000; follows = data.follows; return; }
  if ('rest' in data) { resting = data.rest; if (!resting && !still && !going) { going = true; last = performance.now(); next(frame); } return; }
  if (data.wide) {
    const k = data.sharp; gl.canvas.width = Math.round(data.wide * k); gl.canvas.height = Math.round(data.high * k); still = data.still; quiet = 0;
    for (const { program, at } of [kit.plate, kit.grain]) { gl.useProgram(program); gl.uniform2f(at.uPage, data.wide, data.high); gl.uniform2f(at.uAt, data.x, data.y); gl.uniform1f(at.uSize, data.size); }
    gl.uniform1f(kit.grain.at.uGrain, Math.max(1.4, k * 0.9));
  }
  if (!seen) { heap(); ringAt(changed + 5000, 16); for (let i = 0; i < (still ? 220 : 4); i++) shake(0.9 * (1 - i / 260) + 0.1, 0, 1, 1); }
  if (still) { draw(); return; }
  if (!going && !resting) { going = true; last = performance.now(); next(frame); }
};

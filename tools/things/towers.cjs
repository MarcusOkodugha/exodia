// The buildings your year's plates stand beside in the Wrap (48-plates.js, towerOn), rendered here from their own measures, lit at night, on nothing.
//   Burj Khalifa: three wings around a core, each stepping back in turn as it climbs, the last floor at 585 m, the spire to 828 m.
//   Turning Torso: nine blocks turned 90 degrees in all, 190 m.
//   node tools/things/towers.cjs <folder of the npm package three> public/things
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const [three, out] = process.argv.slice(2).map((one) => path.resolve(one));
const page = `<body style="margin:0"><script type="module">
import * as T from '/three/build/three.module.js';
const windows = (lit, seed) => { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 1024); let s = seed; const any = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let y = 0; y < 1024; y += 8) { const floor = any() < 0.12 ? 0.05 : lit * (0.5 + any()); for (let x = 0; x < 512; x += 8) if (any() < floor) { const v = 0.35 + any() * 0.65; g.fillStyle = 'rgb(' + [255, 214, 160].map((n) => Math.round(n * v)).join() + ')'; g.fillRect(x + 1, y + 2, 6, 4); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 96, 1 / 256); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t; };
const skin = () => { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#7f8b98'; g.fillRect(0, 0, 512, 1024); for (let x = 0; x < 512; x += 8) { g.fillStyle = '#d9e0e6'; g.fillRect(x, 0, 2, 1024); } g.fillStyle = 'rgba(30,38,48,0.55)'; for (let y = 0; y < 1024; y += 8) g.fillRect(0, y, 512, 3); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 96, 1 / 256); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t; };
const look = (lit, seed) => new T.MeshStandardMaterial({ map: skin(), emissive: 0xffffff, emissiveMap: windows(lit, seed), emissiveIntensity: 1.5, metalness: 0.35, roughness: 0.42 });
const steel = new T.MeshStandardMaterial({ color: 0xc9d2da, metalness: 0.4, roughness: 0.35, emissive: 0x8a9099, emissiveIntensity: 0.25 });
const up = (shape, high, mat) => { const geo = new T.ExtrudeGeometry(shape, { depth: high, bevelEnabled: false, curveSegments: 20 }); geo.rotateX(-Math.PI / 2); return new T.Mesh(geo, mat); };
const put = (group, x) => { x.castShadow = x.receiveShadow = true; group.add(x); return x; };
const made = {
  burj() {
    const all = new T.Group(), mat = look(0.42, 11), dark = new T.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.8 }), many = 18;
    for (let k = 0; k < many; k += 1) { const ring = 5 - Math.floor(k / 3), wing = k % 3, far = 17 + ring * 10.5, half = 8.5 + (5 - ring) * 0.5, high = 105 + 480 * (k / (many - 1)) ** 0.92, s = new T.Shape(); s.moveTo(0, -half); s.lineTo(far - half, -half); s.absarc(far - half, 0, half, -Math.PI / 2, Math.PI / 2); s.lineTo(0, half); s.closePath();
      const one = put(all, up(s, high, mat)); one.rotation.y = wing * Math.PI * 2 / 3 + 0.5; const cap = put(all, up(s, 2.4, steel)); cap.position.y = high; cap.rotation.y = one.rotation.y; for (const floor of [0.26, 0.5, 0.74]) { const band = up(s, 5, dark); band.scale.set(1.006, 1, 1.02); band.position.y = high * floor; band.rotation.y = one.rotation.y; all.add(band); } }
    for (const [r, from, to] of [[13, 0, 601], [9.5, 601, 640], [7, 640, 684], [4.8, 684, 730], [3, 730, 775], [1.6, 775, 806], [0.8, 806, 828]]) { const one = put(all, new T.Mesh(new T.CylinderGeometry(r * 0.94, r, to - from, 28), steel)); one.position.y = (from + to) / 2; }
    return [all, 828, 170];
  },
  torso() {
    const all = new T.Group(), mat = look(0.3, 5), floors = 54, high = 190 / floors;
    for (let at = 0; at < floors; at += 1) { const gap = at % 6 === 5 && at < floors - 1, s = new T.Shape(), a = gap ? 9 : 12; s.moveTo(-a, -a); s.quadraticCurveTo(0, -a - 1.5, a, -a); s.quadraticCurveTo(a + 1.5, 0, a, a); s.lineTo(0, a + (gap ? 2 : 6)); s.lineTo(-a, a); s.quadraticCurveTo(-a - 1.5, 0, -a, -a); const one = put(all, up(s, high * 0.96, gap ? steel : mat)); one.position.y = at * high; one.rotation.y = at / floors * Math.PI / 2 + 0.3; }
    return [all, 190, 44];
  }
};
window.draw = (name) => { const [thing, high, wide] = made[name](), scene = new T.Scene(), tall = 1400, across = Math.round(tall * wide / high / 1.0), r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(2); r.setSize(across, tall); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; scene.add(thing);
  const cam = new T.OrthographicCamera(-wide / 2, wide / 2, high, 0, 1, 4000); cam.position.set(0, 0, 1500); scene.add(new T.HemisphereLight(0x9db4d6, 0x2b2018, 0.55));
  const key = new T.DirectionalLight(0xffe2bd, 3.1); key.position.set(-900, 700, 800); key.target.position.set(0, high / 2, 0); key.castShadow = true; Object.assign(key.shadow.camera, { left: -500, right: 500, top: 700, bottom: -700, near: 1, far: 3000 }); key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.6; scene.add(key, key.target);
  const rim = new T.DirectionalLight(0xb4c4dc, 1.0); rim.position.set(900, 300, -250); scene.add(rim); r.render(scene, cam);
  const small = document.createElement('canvas'); small.width = across; small.height = tall; const g = small.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(r.domElement, 0, 0, across, tall); return small.toDataURL('image/webp', 0.86); };
window.ready = true;
</script>`;
(async () => {
  const server = http.createServer((ask, give) => { if (ask.url === '/') { give.setHeader('content-type', 'text/html'); give.end(page); return; } const file = path.join(three, ask.url.replace('/three/', '')); if (!file.startsWith(three) || !fs.existsSync(file)) { give.statusCode = 404; give.end(); return; } give.setHeader('content-type', 'text/javascript'); give.end(fs.readFileSync(file)); }).listen(0);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), tab = await browser.newPage(); tab.on('console', (one) => console.log(one.text())); tab.on('pageerror', (one) => console.log(String(one)));
  await tab.goto(`http://localhost:${server.address().port}/`); await tab.waitForFunction('window.ready');
  for (const name of ['burj', 'torso']) { const url = await tab.evaluate((one) => window.draw(one), name); fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(url.split(',')[1], 'base64')); }
  await browser.close(); server.close();
})();

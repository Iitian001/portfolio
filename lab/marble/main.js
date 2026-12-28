import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildNav, buildPage, clamp, lerp, makeRenderer, noiseBuffer, openSource, phone, reduced, rng, run, smooth, soundToggle } from '../shared/core.js';

const sections = buildPage({
  start: 'I build web apps and the AI inside them.',
  hint: phone() ? 'Scroll to roll the marble. Tap to drop more.' : 'Scroll to roll the marble. Click anywhere to drop more.',
  merged: '12 merged', mergedText: 'Each marble is a pull request merged into one of two AI projects.',
  contact: 'Ring me',
});
const names = ['Shreyash', 'ArtBloom', 'ui.artbloom', 'Local Dive', 'Design Craft', 'Merged', 'Contact'];
const navLinks = buildNav(names);

const PINK = 0xf4b6c2, COBALT = 0x2436d9, TOMATO = 0xff4326, BUTTER = 0xffcb2e, MINT = 0x12a883, WHITE = 0xfff8f0, PLUM = 0x4a1650, BRASS = 0xe0a23a;
const renderer = makeRenderer();
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(PINK);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.55;
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 400);
const sun = new THREE.DirectionalLight(0xfff1e0, 2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
scene.add(sun, sun.target);

const gloss = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, ...extra });
const metal = (color, roughness = 0.18) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 2.1 });
const M = { cobalt: gloss(COBALT), tomato: gloss(TOMATO), butter: gloss(BUTTER), mint: gloss(MINT), white: gloss(WHITE), plum: gloss(PLUM), pink: gloss(0xff86a8), brass: metal(BRASS, 0.24), steel: metal(0xe8ecf4, 0.06), wood: new THREE.MeshStandardMaterial({ color: 0xe7b27a, roughness: 0.7 }) };
const mesh = (geometry, material, parent = scene, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const cyl = (r, h, n = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
const canvasTexture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Pegboard wall.
const holes = canvasTexture(128, 128, (g) => { g.fillStyle = '#f4b6c2'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#eba5b2'; g.beginPath(); g.arc(64, 64, 11, 0, 7); g.fill(); g.fillStyle = '#e399a8'; g.beginPath(); g.arc(64, 61, 9, 0, 7); g.fill(); });
holes.wrapS = holes.wrapT = THREE.RepeatWrapping; holes.repeat.set(420, 300);
const wall = mesh(new THREE.PlaneGeometry(420, 300), new THREE.MeshStandardMaterial({ map: holes, roughness: 0.85 }), scene, 48, -27, -2.4);
wall.castShadow = false;

// Track -----------------------------------------------------------------
const DX = 16, DY = -9, STATIONS = 7;
const centre = (i) => new THREE.Vector2(i * DX, i * DY);
const local = [
  [[0.3, 3.75], [2.4, 3.5], [5.4, 3.2], [7.2, 2.5], [7.9, 0.6], [8.2, -1.6], [9, -2.9]],
  ...Array.from({ length: 5 }, () => [[0.1, 5.2], [0.8, 4.7], [1.1, 3.2], [1.15, 0.4], [1.45, -1.7], [2.6, -2.75], [5, -3], [7.4, -3.15]]),
  [[0.1, 5.2], [0.8, 4.7], [1.1, 3.2], [1.15, 0.4], [1.4, -1.6], [2.2, -2.5], [3.1, -2.3], [3.7, -1.5], [3.85, -1.05]],
];
const controls = [];
local.forEach((pts, i) => {
  const c = centre(i);
  pts.forEach(([x, y]) => controls.push(new THREE.Vector3(c.x + x, c.y + y, 0)));
  if (i < STATIONS - 1) for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI * 2, R = 1.75; controls.push(new THREE.Vector3(c.x + 11.1 + Math.sin(a) * R + (k / 10 - 0.5) * 0.9, c.y - 3.4 + R - Math.cos(a) * R, 0.75 - k * 0.15)); }
});
const curve = new THREE.CatmullRomCurve3(controls, false, 'centripetal');
const SAMPLES = 3600, path = curve.getSpacedPoints(SAMPLES), LENGTH = curve.getLength();
const at = (u, out) => { const k = clamp(u) * SAMPLES, i = Math.min(SAMPLES - 1, k | 0); return out.copy(path[i]).lerp(path[i + 1], k - i); };
const tangent = (u, out) => { const i = clamp(Math.round(clamp(u) * SAMPLES), 1, SAMPLES - 1); return out.copy(path[i + 1]).sub(path[i - 1]).normalize(); };
const nearest = (i, x, y) => { const c = centre(i); let best = 0, d = 1e9; path.forEach((p, k) => { const q = (p.x - c.x - x) ** 2 + (p.y - c.y - y) ** 2; if (q < d) { d = q; best = k; } }); return best / SAMPLES; };
{
  const T = new THREE.Vector3(), left = [], right = [];
  const pegs = [];
  for (let k = 0; k <= SAMPLES; k += 4) {
    tangent(k / SAMPLES, T);
    const p = path[k], base = new THREE.Vector3(p.x + T.y * 0.4, p.y - T.x * 0.4, p.z);
    left.push(base.clone().setZ(p.z + 0.25)); right.push(base.clone().setZ(p.z - 0.25));
    if (k % 60 === 0) pegs.push([base, T.x > -0.2]);
  }
  for (const side of [left, right]) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(side), 1700, 0.075, 7); mesh(g, M.cobalt).frustumCulled = false; }
  const rod = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.065, 0.065, 1, 10).rotateX(Math.PI / 2), M.white, pegs.length), cap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 14, 10), M.tomato, pegs.length), m = new THREE.Matrix4();
  pegs.forEach(([b, ok], i) => { const len = ok ? b.z + 0.3 + 2.4 : 0.001; m.makeScale(1, 1, len).setPosition(b.x, b.y - 0.05, b.z + 0.3 - len / 2); rod.setMatrixAt(i, m); m.makeScale(ok ? 1 : 0, ok ? 1 : 0, ok ? 1 : 0).setPosition(b.x, b.y - 0.05, b.z + 0.34); cap.setMatrixAt(i, m); });
  rod.castShadow = cap.castShadow = true; rod.frustumCulled = cap.frustumCulled = false; scene.add(rod, cap);
}

// Mechanisms: each returns update(progress 0..1, state) --------------------
const station = (i, x = 4.3, y = 0.6, z = -0.6) => { const g = new THREE.Group(), c = centre(i); g.position.set(c.x + x, c.y + y, z); scene.add(g); return g; };
const ease = (t) => { t = clamp(t); return 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; }; // overshoots, like a spring
const mechanisms = [];

{ // 0: the portrait, cut out of plywood
  const g = station(0, 4.2, -0.35, -0.9);
  mesh(cyl(2.95, 0.3, 72), M.butter, g, 0, 0.1, -0.9).rotation.x = Math.PI / 2;
  const rays = new THREE.Group(); g.add(rays); rays.position.set(0, 0.1, -0.7);
  for (let k = 0; k < 12; k++) { const h = new THREE.Group(); h.rotation.z = (k / 12) * Math.PI * 2; rays.add(h); mesh(new THREE.BoxGeometry(0.5, 1.5, 0.12), k % 2 ? M.tomato : M.white, h, 0, 2.05, 0); }
  const map = new THREE.TextureLoader().load(new URL('../public/portrait.webp', import.meta.url).href); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const h = 5.5, geo = new THREE.PlaneGeometry(h * (820 / 860), h), cut = new THREE.Group(); g.add(cut); cut.position.set(0, -0.35, 0.05);
  for (let k = 0; k < 9; k++) { const front = k === 8; mesh(geo, new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, color: front ? 0xffffff : 0x9a6a3e, roughness: 0.55, side: THREE.DoubleSide }), cut, 0, 0, k * 0.03).castShadow = k === 0 || front; }
  mesh(new THREE.BoxGeometry(5.8, 0.35, 1.3), M.wood, g, 0, -3.05, 0.1);
  mechanisms.push((p, { time, pointer }) => { rays.rotation.z = -time * 0.25; cut.rotation.y = pointer.sx * 0.16 + Math.sin(time * 0.9) * 0.03; cut.rotation.x = -pointer.sy * 0.05; });
}
{ // 1: a paint flower that springs open
  const g = station(1, 4.4, 0.55, -0.7), hinges = [];
  mesh(cyl(0.14, 3.4, 16), M.mint, g, 0, -1.7, -0.6);
  const petal = new THREE.SphereGeometry(1, 28, 18).scale(0.52, 1.22, 0.13).translate(0, 1.2, 0);
  for (const [n, s, z, mat, lag] of [[10, 1.12, -0.25, M.tomato, 0.12], [9, 0.86, 0, M.pink, 0.05], [7, 0.58, 0.22, M.butter, 0]]) for (let k = 0; k < n; k++) {
    const arm = new THREE.Group(), hinge = new THREE.Group(); arm.rotation.z = ((k + (n === 9 ? 0.5 : 0)) / n) * Math.PI * 2; arm.position.z = z; arm.scale.setScalar(s); arm.add(hinge); g.add(arm); mesh(petal, mat, hinge); hinges.push([hinge, lag + (k / n) * 0.16, s]);
  }
  mesh(new THREE.SphereGeometry(0.42, 32, 20), M.plum, g, 0, 0, 0.45);
  const r = rng(4), drops = Array.from({ length: 26 }, (_, k) => { const a = r() * 6.28, d = 2.4 + r() * 1.7; return [mesh(new THREE.SphereGeometry(0.1 + r() * 0.16, 16, 12), [M.tomato, M.cobalt, M.butter, M.mint, M.pink][k % 5], g), Math.cos(a) * d, Math.sin(a) * d * 0.9, r()]; });
  mechanisms.push((p, { time }) => {
    hinges.forEach(([h, lag, s]) => { h.rotation.x = lerp(1.45, 0.28 - s * 0.12, ease((p - lag) / 0.62)) + Math.sin(time * 1.4 + lag * 30) * 0.035; });
    g.rotation.z = Math.sin(time * 0.4) * 0.1;
    drops.forEach(([m, x, y, q]) => { const t = clamp((p - 0.25 - q * 0.2) / 0.55); m.position.set(x * t, y * t + Math.sin(t * Math.PI) * 0.6 + Math.sin(time * 1.1 + q * 20) * 0.06, 0.2 + Math.sin(t * Math.PI) * 2.2 - t * 0.5); m.scale.setScalar(Math.max(0.001, Math.min(1, t * 4))); });
  });
}
{ // 2: a wall of interfaces that flips over like dominoes
  const g = station(2, 4.45, 0.85, -0.7), r = rng(12), tiles = [], hue = ['#2436d9', '#ff4326', '#ffcb2e', '#12a883', '#ff86a8', '#4a1650'];
  const face = (kind, c, d) => canvasTexture(320, 240, (x) => {
    const box = (a, b, w, h, f, q = 10) => { x.fillStyle = f; x.beginPath(); x.roundRect(a, b, w, h, q); x.fill(); };
    x.fillStyle = '#fff8f0'; x.fillRect(0, 0, 320, 240); x.fillStyle = c; x.fillRect(0, 0, 320, 38); for (let k = 0; k < 3; k++) { x.fillStyle = '#fff8f0'; x.beginPath(); x.arc(22 + k * 22, 19, 6, 0, 7); x.fill(); }
    if (kind === 0) [60, 110, 80, 140, 100, 160].forEach((h, k) => box(24 + k * 47, 222 - h, 34, h, k % 2 ? d : c, 6));
    if (kind === 1) { x.lineWidth = 26; x.strokeStyle = '#ecd9d4'; x.beginPath(); x.arc(100, 138, 58, 0, 7); x.stroke(); x.strokeStyle = c; x.beginPath(); x.arc(100, 138, 58, -1.57, 2.7); x.stroke(); [0, 1, 2].forEach((k) => box(195, 96 + k * 34, 100 - k * 20, 16, k ? '#dcc6c2' : d, 8)); }
    if (kind === 2) { box(20, 56, 280, 92, c); box(20, 164, 190, 18, '#4a1650', 8); box(20, 194, 110, 30, d, 14); }
    if (kind === 3) [0, 1, 2].forEach((k) => { box(20, 58 + k * 58, 44, 44, k === 1 ? d : c, 22); box(80, 62 + k * 58, 180 - k * 30, 14, '#4a1650', 7); box(80, 86 + k * 58, 130, 11, '#dcc6c2', 6); });
    if (kind === 4) { x.strokeStyle = c; x.lineWidth = 12; x.lineJoin = 'round'; x.beginPath(); [[20, 200], [80, 140], [130, 170], [190, 90], [240, 120], [300, 64]].forEach(([a, b]) => x.lineTo(a, b)); x.stroke(); box(20, 58, 90, 24, d, 12); }
    if (kind === 5) for (let k = 0; k < 6; k++) box(20 + (k % 3) * 96, 58 + ((k / 3) | 0) * 86, 84, 74, k % 4 === 0 ? c : k % 3 === 1 ? d : '#ecd9d4', 14);
  });
  const geo = new THREE.BoxGeometry(1.48, 1.11, 0.12);
  for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
    const k = row * 3 + col, c = hue[k % 5], d = hue[(k * 2 + 3) % 6 === k % 5 ? 5 : (k * 2 + 3) % 6], edge = gloss(c), t = new THREE.Group();
    t.position.set((col - 1) * 1.66 + 0.15, (1.5 - row) * 1.3, 0); g.add(t);
    mesh(geo, [edge, edge, edge, edge, new THREE.MeshPhysicalMaterial({ map: face(k % 6, c, d), roughness: 0.4, clearcoat: 0.6 }), gloss(c)], t);
    mesh(cyl(0.05, 1.7, 10).rotateZ(Math.PI / 2), M.steel, g, t.position.x, t.position.y, 0);
    tiles.push([t, (col + row * 0.9) * 0.1, r()]);
  }
  const v = new THREE.Vector3();
  mechanisms.push((p, { time, pointer, on }) => tiles.forEach(([t, lag, q]) => {
    let push = 0;
    if (on) { t.getWorldPosition(v).project(camera); push = smooth(0.42, 0, Math.hypot((v.x - pointer.x) * camera.aspect * 0.7, v.y - pointer.y)); }
    t.rotation.x = lerp(Math.PI * 3, 0, ease((p - lag * 0.8) / 0.5)) + Math.sin(time * 1.2 + q * 9) * 0.05 + push * 0.6;
    t.position.z = push * 0.7;
  }));
}
const bubbles = [];
{ // 3: a diver lowered into a glass tank
  const g = station(3, 4.2, -0.75, 0), W = 6.7, H = 6.2, D = 3;
  const water = new THREE.Mesh(new THREE.BoxGeometry(W - 0.1, H - 0.8, D - 0.1), new THREE.MeshPhysicalMaterial({ color: 0x1f8fff, transparent: true, opacity: 0.34, roughness: 0.05, depthWrite: false })); water.position.set(0, -0.4, 0); water.renderOrder = 2; g.add(water);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.1, D - 0.1, 50, 14).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.75, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); top.position.y = H / 2 - 0.8; top.renderOrder = 3; g.add(top);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0, depthWrite: false })); glass.renderOrder = 4; g.add(glass);
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) mesh(cyl(0.09, H + 0.2, 12), M.tomato, g, x, 0, z);
  for (const y of [-H / 2, H / 2]) for (const z of [-D / 2, D / 2]) mesh(cyl(0.09, W, 12).rotateZ(Math.PI / 2), M.tomato, g, 0, y, z);
  mesh(new THREE.BoxGeometry(W + 0.3, 0.25, D + 0.3), M.butter, g, 0, -H / 2 - 0.1, 0);
  const suit = new THREE.Group(); g.add(suit);
  mesh(new THREE.SphereGeometry(1.15, 40, 28), M.brass, suit); mesh(cyl(1.35, 0.35, 40, 0.95), M.brass, suit, 0, -1.08, 0); mesh(cyl(1.6, 0.25, 40, 1.35), M.brass, suit, 0, -1.35, 0);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; mesh(new THREE.SphereGeometry(0.09, 12, 8), M.steel, suit, Math.cos(a) * 1.42, -1.18, Math.sin(a) * 1.42); }
  mesh(new THREE.TorusGeometry(0.72, 0.13, 16, 48), M.brass, suit, 0, 0.02, 0.92); mesh(new THREE.CircleGeometry(0.7, 40), gloss(0x0b1350), suit, 0, 0.02, 0.95);
  for (const s of [-1, 1]) { const port = mesh(new THREE.TorusGeometry(0.36, 0.09, 12, 32), M.brass, suit, s * 1.06, 0.05, 0.1); port.rotation.y = Math.PI / 2; }
  const a = new THREE.Shape([[-0.24, 0.4], [0.36, -0.12], [0.08, -0.15], [0.22, -0.42], [0.06, -0.49], [-0.07, -0.21], [-0.24, -0.36]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrow = mesh(new THREE.ExtrudeGeometry(a, { depth: 0.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.5 }), suit, 0, 0.02, 0.98);
  const chain = mesh(cyl(0.05, 6, 8), M.steel, suit, 0, 4.1, 0);
  const r = rng(8), b = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, roughness: 0 }), 60), m = new THREE.Matrix4(), spots = Array.from({ length: 60 }, () => [r(), r(), r(), r()]); b.renderOrder = 1; g.add(b);
  const pos = top.geometry.attributes.position;
  mechanisms.push((p, { time, pointer, on }) => {
    suit.position.set(0.55, lerp(4.6, -0.1, ease(p / 0.8)) + Math.sin(time * 0.8) * 0.1, -0.35); suit.rotation.set(-pointer.sy * 0.2, pointer.sx * 0.5 - 0.15, Math.sin(time * 0.7) * 0.05); chain.rotation.z = -suit.rotation.z; arrow.rotation.z = Math.sin(time * 2) * 0.12;
    if (!on) return;
    const splash = Math.exp(-(((p - 0.55) * 5) ** 2));
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, Math.sin(x * 2 + time * 2.2) * 0.04 + Math.sin(z * 3 - time * 1.7) * 0.03 + splash * Math.sin(Math.hypot(x + 0.4, z) * 5 - time * 9) * 0.16); }
    pos.needsUpdate = true; top.geometry.computeVertexNormals();
    spots.forEach(([a1, a2, a3, a4], i) => { const t = (a1 + time * (0.1 + a2 * 0.14)) % 1, s = (0.03 + a3 * 0.09) * Math.min(1, t * 6) * p; m.makeScale(s, s, s).setPosition(lerp(i % 3 ? 0.4 : -2.6, i % 3 ? 2.6 : 2.8, a4) + Math.sin(time * 2 + i) * 0.08, -2.5 + t * 4.45, (a2 - 0.3) * 1.8); b.setMatrixAt(i, m); });
    b.instanceMatrix.needsUpdate = true;
  });
}
{ // 4: a drawing drum, where a pencil draws a rosette
  const g = station(4, 4.4, 0.75, -0.9);
  const gears = [[1.5, -2.55, -2.1, M.tomato, 18], [0.85, 2.75, -2.05, M.mint, 11], [0.7, 2.85, 2.1, M.butter, 9]].map(([R, x, y, mat, n]) => { const q = new THREE.Group(); q.position.set(x, y, -0.55); g.add(q); mesh(cyl(R, 0.28, 48).rotateX(Math.PI / 2), mat, q); for (let k = 0; k < n; k++) { const h = new THREE.Group(); h.rotation.z = (k / n) * 6.283; q.add(h); mesh(new THREE.BoxGeometry(R * 0.2, 0.3, 0.28), mat, h, 0, R + 0.1, 0); } mesh(cyl(R * 0.28, 0.5, 24).rotateX(Math.PI / 2), M.steel, q); return [q, R]; });
  const drum = new THREE.Group(); g.add(drum); mesh(cyl(2.62, 0.4, 80).rotateX(Math.PI / 2), M.cobalt, drum); mesh(cyl(2.42, 0.44, 80).rotateX(Math.PI / 2), M.white, drum);
  const spot = (t) => { const a = t * Math.PI * 2 * 7; return new THREE.Vector3(Math.cos(a) * 1.25 + Math.cos(a * 2.571428) * 0.9, Math.sin(a) * 1.25 - Math.sin(a * 2.571428) * 0.9, 0.24); };
  class Rosette extends THREE.Curve { getPoint(t) { return spot(t); } }
  const line = mesh(new THREE.TubeGeometry(new Rosette(), 1400, 0.032, 6), M.tomato, drum); line.castShadow = false; const total = line.geometry.index.count;
  const pencil = new THREE.Group(), body = new THREE.Group(); g.add(pencil); pencil.add(body);
  mesh(cyl(0.0, 0.18, 6, 0.055), M.plum, body, 0, 0.09, 0); mesh(cyl(0.055, 0.5, 6, 0.21), M.wood, body, 0, 0.43, 0); mesh(cyl(0.21, 2.5, 6), M.butter, body, 0, 1.93, 0); mesh(cyl(0.22, 0.28, 20), M.steel, body, 0, 3.3, 0); mesh(cyl(0.21, 0.3, 20), M.pink, body, 0, 3.58, 0); body.rotation.set(0.75, 0, -0.62);
  const v = new THREE.Vector3();
  mechanisms.push((p, { time }) => {
    const turn = p * 2.2 + time * 0.12, t = Math.min(1, 0.02 + p * 0.98), live = p >= 1 ? (time * 0.03) % 1 : t;
    drum.rotation.z = turn; gears.forEach(([q, R], i) => { q.rotation.z = -turn * (2.6 / R) * (i ? 1 : 1); });
    line.geometry.setDrawRange(0, Math.floor((total / 3) * t) * 3);
    pencil.position.copy(v.copy(spot(live)).applyAxisAngle(THREE.Object3D.DEFAULT_UP.clone().set(0, 0, 1), turn)); body.rotation.z = -0.62 + Math.sin(time * 9) * 0.03;
  });
}
{ // 5: twelve marbles, one per merged pull request, into two jars
  const g = station(5, 4.35, 0.35, -0.5), counts = openSource.map((o) => o.pulls.length), balls = [];
  counts.forEach((count, j) => {
    const x = j ? 1.75 : -1.45, mat = j ? M.tomato : M.cobalt, R = 1.08, H = 2.5;
    const jar = new THREE.Mesh(cyl(R, H, 48).clone(), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0, depthWrite: false, side: THREE.DoubleSide })); jar.position.set(x, -1.05, 0.1); jar.renderOrder = 3; g.add(jar);
    mesh(new THREE.TorusGeometry(R, 0.07, 10, 48).rotateX(Math.PI / 2), M.brass, g, x, H / 2 - 1.05, 0.1); mesh(cyl(R + 0.08, 0.16, 48), M.butter, g, x, -H / 2 - 1.1, 0.1);
    const tag = canvasTexture(512, 150, () => {}); document.fonts.load('600 68px Outfit').catch(() => {}).then(() => { const c = tag.image.getContext('2d'); c.fillStyle = '#fff8f0'; c.beginPath(); c.roundRect(4, 4, 504, 142, 40); c.fill(); c.fillStyle = '#2b0b2e'; c.font = '600 68px Outfit, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${openSource[j].name}  ${count}`, 256, 80); tag.needsUpdate = true; });
    const plate = mesh(new THREE.PlaneGeometry(1.75, 0.51), new THREE.MeshStandardMaterial({ map: tag, transparent: true, roughness: 0.6 }), g, x, -0.35, R + 0.2); plate.renderOrder = 5; plate.castShadow = false;
    for (let k = 0; k < count; k++) {
      const spread = count > 1 ? k / (count - 1) - 0.5 : 0, sx = x + spread * (j ? 3 : 2.5), a = k * 2.4, ring = k % 4 === 3 ? 0 : 0.55;
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(sx, 5.4, -0.6 - Math.abs(spread)), new THREE.Vector3(sx, 3.4, -0.5), new THREE.Vector3(x + spread * 1.4, 1.9, -0.2), new THREE.Vector3(x + spread * 0.5, 0.75, 0.05), new THREE.Vector3(x + Math.cos(a) * ring, -1.85 + Math.floor(k / 4) * 0.62, 0.1 + Math.sin(a) * ring)]);
      const rod = new THREE.CatmullRomCurve3(c.getPoints(40).slice(0, 29).map((q) => q.add(new THREE.Vector3(0, -0.02, -0.38)))); mesh(new THREE.TubeGeometry(rod, 50, 0.05, 6), mat, g);
      balls.push([mesh(new THREE.SphereGeometry(0.33, 32, 22), mat, g), c, (k + j * 0.5) / 7.5]);
    }
  });
  mechanisms.push((p, { time }) => balls.forEach(([b, c, lag]) => { const t = clamp((p - lag * 0.55) / 0.42); c.getPoint(t * t * 0.4 + t * 0.6, b.position); if (t >= 1) b.position.y += Math.abs(Math.sin(time * 1.3 + lag * 12)) * 0.03; }));
}
let ring = 0;
{ // 6: the bell
  const g = station(6, 3.9, 3.4, 0), swing = new THREE.Group(); g.add(swing);
  mesh(new THREE.BoxGeometry(4.6, 0.4, 0.6), M.tomato, g, 0, 0.25, -0.6); for (const x of [-2.1, 2.1]) mesh(cyl(0.16, 6.6, 16), M.tomato, g, x, -3.1, -0.9);
  mesh(new THREE.LatheGeometry([[0.12, 0], [0.55, -0.08], [0.85, -0.45], [0.98, -1.2], [1.12, -2], [1.45, -2.6], [1.62, -2.85], [1.5, -2.9], [1.02, -2], [0.75, -0.6], [0, -0.3]].map(([x, y]) => new THREE.Vector2(x, y)), 64), new THREE.MeshStandardMaterial({ color: BRASS, metalness: 1, roughness: 0.2, side: THREE.DoubleSide }), swing);
  mesh(new THREE.SphereGeometry(0.34, 24, 16), M.plum, swing, 0, -2.95, 0);
  mechanisms.push((p, { time }) => { swing.rotation.z = Math.sin(time * 5) * 0.4 * ring; });
}

// The marbles -----------------------------------------------------------
const hero = mesh(new THREE.SphereGeometry(0.42, 48, 32), M.steel);
const extras = Array.from({ length: 26 }, (_, i) => { const m = mesh(new THREE.SphereGeometry(0.3, 24, 16), [M.tomato, M.butter, M.mint, M.white, M.pink][i % 5]); m.visible = false; return { m, mode: 0, u: 0, v: 0, vx: 0, vy: 0, z: 0 }; });
let nextExtra = 0;
const drop = (x, y) => { const e = extras[nextExtra++ % extras.length]; Object.assign(e, { mode: 1, vx: (Math.random() - 0.5) * 1.5, vy: 0, z: 0 }); e.m.position.set(x, y, 0); e.m.visible = true; };
const stepExtras = (dt) => {
  for (const e of extras) {
    if (!e.mode) continue;
    const p = e.m.position;
    if (e.mode === 1) { // falling until it lands on the rail
      e.vy -= 16 * dt; p.x += e.vx * dt; p.y += e.vy * dt;
      for (let k = 4; k < SAMPLES; k += 4) { const q = path[k]; if (Math.abs(q.x - p.x) < 0.3 && Math.abs(q.y - p.y) < 0.34) { const T = tangent(k / SAMPLES, v3); if (T.x < 0.25) continue; e.mode = 2; e.u = k / SAMPLES; e.v = Math.max(1, e.vx * T.x + e.vy * T.y); sound.call('tick'); break; } }
      if (p.y < camera.position.y - 14) { e.mode = 0; e.m.visible = false; }
    } else {
      const T = tangent(e.u, v3); e.v = clamp(e.v - T.y * 15 * dt - e.v * 0.35 * dt, 3.2, 17); e.u += (e.v * dt) / LENGTH;
      if (e.u >= 1) { e.mode = 0; e.m.visible = false; } else { at(e.u, p); p.x += T.y * 0.12; p.y -= T.x * 0.12; }
    }
  }
};
const v3 = new THREE.Vector3(), heroAt = new THREE.Vector3(), look = new THREE.Vector3(), eye = new THREE.Vector3(), ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();

const stops = [[0, nearest(0, 1, 3.7)], [0.4, nearest(0, 5.4, 3.2)]];
for (let i = 1; i < STATIONS; i++) { stops.push([i - 0.3, nearest(i, 0.8, 4.7)], [i, i === 6 ? 1 : nearest(i, 2.6, -2.75)]); if (i < 6) stops.push([i + 0.38, nearest(i, 6.8, -3.1)]); }
const marbleAt = (pos) => { let k = 0; while (k < stops.length - 2 && pos > stops[k + 1][0]) k++; const [a, ua] = stops[k], [b, ub] = stops[k + 1]; return lerp(ua, ub, clamp((pos - a) / (b - a))); };

const sound = soundToggle((ctx, out) => {
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = noiseBuffer(ctx, 3); src.loop = true; f.type = 'bandpass'; f.frequency.value = 420; g.gain.value = 0; src.connect(f).connect(g).connect(out); src.start();
  const note = (freq, long, vol) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.frequency.value = freq; e.gain.setValueAtTime(vol, ctx.currentTime); e.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + long); o.connect(e).connect(out); o.start(); o.stop(ctx.currentTime + long); };
  return { roll: (speed) => { g.gain.setTargetAtTime(Math.min(1.4, speed * 0.09), ctx.currentTime, 0.06); f.frequency.setTargetAtTime(300 + speed * 45, ctx.currentTime, 0.06); }, tick: () => note(900 + Math.random() * 900, 0.12, 0.12), bell: () => [523, 1046.5, 1444, 2093, 2830].forEach((q, i) => note(q, 3.4 - i * 0.5, 0.2 / (i + 1))) };
});

let finale = 0, rung = false, lastU = 0, ambient = 0.5;
const update = (state) => {
  const { pos, dt, time, pointer } = state, i = Math.min(STATIONS - 1, Math.floor(pos)), f = pos - i;
  const u = marbleAt(pos); at(u, heroAt); hero.position.copy(heroAt); hero.rotation.z = (-u * LENGTH) / 0.42;
  sound.call('roll', Math.abs(((u - lastU) * LENGTH) / Math.max(dt, 0.001))); lastU = u;
  mechanisms.forEach((run2, k) => { const p = k ? smooth(-0.34, 0.1, pos - k) : 1; run2(p, { ...state, on: Math.abs(pos - k) < 0.8 }); });

  if (pos > 5.97 && !rung) { rung = true; ring = 1; sound.call('bell'); } if (pos < 5.8) rung = false;
  ring *= Math.exp(-dt * 0.45);
  finale = lerp(finale, pos > 5.96 && ring < 0.75 ? 1 : 0, 1 - Math.exp(-dt * (pos > 5.96 ? 1.3 : 5)));

  if (!reduced) { ambient -= dt; if (ambient < 0) { ambient = 1.8 + Math.random() * 1.6; const e = extras[nextExtra++ % extras.length]; Object.assign(e, { mode: 2, u: Math.max(0.0005, u - 0.03 - Math.random() * 0.02), v: 5 }); e.m.visible = true; } stepExtras(Math.min(dt, 0.033)); }

  // The camera rests on a station, then chases the marble to the next one.
  const small = phone(), aspect = camera.aspect, dist = small ? 21 : Math.max(14.6, 23.5 / aspect);
  const rest = (k) => { const c = centre(k); return v3.set(c.x + (small ? 4.1 : 0.1), c.y + (small ? (k === 5 ? -5.2 : -3.6) : 0.25), 0); };
  const go = i < STATIONS - 1 ? smooth(0.44, 0.78, f) : 0;
  look.copy(rest(i)); if (go) look.lerp(rest(i + 1).clone(), go);
  const chase = i < STATIONS - 1 ? smooth(0.4, 0.54, f) * (1 - smooth(0.66, 0.84, f)) : 0;
  look.lerp(v3.copy(heroAt).setZ(0), chase * 0.92);
  let z = lerp(dist, small ? 13 : 9.5, chase);
  if (finale > 0.001) { const e = finale * finale * (3 - 2 * finale); look.lerp(v3.set(small ? 97 : 47, small ? -58 : -28, 0), e); z = lerp(z, small ? 44 : Math.max(112, 186 / aspect), e); }
  eye.set(look.x + pointer.sx * z * 0.07 + chase * 2.2, look.y + pointer.sy * z * 0.045 + 0.6 + chase * 1.4, z);
  camera.position.copy(eye); camera.lookAt(look);
  const reach = lerp(13, 60, finale), sc = sun.shadow.camera; if (Math.abs(sc.right - reach) > 0.5) { Object.assign(sc, { left: -reach, right: reach, top: reach, bottom: -reach }); sc.updateProjectionMatrix(); }
  sun.target.position.copy(look); sun.position.set(look.x - 7, look.y + 11, 17);
  renderer.render(scene, camera);
};

const { onPress } = run({ update, sections, navLinks, renderer, resize: (w, h) => { camera.aspect = w / h; camera.updateProjectionMatrix(); } });
onPress(({ pointer }) => { ray.setFromCamera(pointer, camera); if (ray.ray.intersectPlane(floor, hit)) for (let k = 0; k < 3; k++) drop(hit.x + (Math.random() - 0.5) * 0.7, hit.y + k * 0.5); });

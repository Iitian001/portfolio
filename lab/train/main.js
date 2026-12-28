import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildNav, buildPage, clamp, lerp, makeRenderer, noiseBuffer, openSource, phone, reduced, rng, run, smooth, soundToggle } from '../shared/core.js';

const sections = buildPage({
  start: 'I build web apps and the AI inside them.',
  hint: phone() ? 'Scroll to drive. Tap to blow the whistle.' : 'Scroll to drive the train. Click to blow the whistle.',
  merged: '12 wagons, 12 merges', mergedText: 'Every wagon that couples on is a pull request of mine merged into one of these two projects.',
  contact: 'Last stop. Write to me',
});
const names = ['Shreyash', 'ArtBloom', 'ui.artbloom', 'Local Dive', 'Design Craft', 'Merged', 'Contact'];
const navLinks = buildNav(names);
const small = phone();

const renderer = makeRenderer();
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, 60, 330);
const camera = new THREE.PerspectiveCamera(small ? 62 : 40, 1, 0.5, 900);
const C = (h) => new THREE.Color(h);
const hemi = new THREE.HemisphereLight(0xffffff, 0x887766, 1.6), sun = new THREE.DirectionalLight(0xffffff, 2);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.12;
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 40, bottom: -30, near: 1, far: 160 });
scene.add(hemi, sun, sun.target);

const lam = (color, extra = {}) => new THREE.MeshLambertMaterial({ color, ...extra });
const glow = (color, k = 1) => new THREE.MeshLambertMaterial({ color: 0x000000, emissive: color, emissiveIntensity: k });
const mesh = (g, m, parent = scene, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (r, h, n = 20, top = r) => new THREE.CylinderGeometry(top, r, h, n), ball = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
const paint = (g, hex) => { g = g.index ? g.toNonIndexed() : g; const c = C(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const go = () => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; }; go(); t.redraw = go; return t; };
const M = { maroon: lam(0xa3142e), cream: lam(0xffeecb), brass: lam(0xf0a92c), black: lam(0x221a2b), blue: lam(0x1f49c4), red: lam(0xe23a22), steel: lam(0x9aa3b5), yellow: lam(0xffce1f), pink: lam(0xff5f93), green: lam(0x1f8f5a), wood: lam(0xa8643a), window: glow(0xffd98a) };

const GAP = 130, STOPS = 7, END = GAP * (STOPS - 1), BRIDGE = GAP * 3;
const sea = (x) => 1 - smooth(48, 68, Math.abs(x - BRIDGE));

// Light of the day, one palette per stop --------------------------------
const DAY = [
  { top: 0x86a4e6, low: 0xffd0a4, sun: 0xfff0c0, light: 0xffc890, li: 2.2, sky: 0xc9d6ff, soil: 0xc58a6a, hi: 1.7, at: [-0.55, 0.16], star: 0, rain: 0, fog: 300 },
  { top: 0x3f9fe8, low: 0xd8f3e0, sun: 0xffffff, light: 0xfff3d6, li: 2.7, sky: 0xd8f0ff, soil: 0x9fb060, hi: 1.7, at: [-0.4, 0.5], star: 0, rain: 0, fog: 360 },
  { top: 0x1f86e0, low: 0xffe9bf, sun: 0xffffff, light: 0xffefc8, li: 3, sky: 0xe6f3ff, soil: 0xd9a766, hi: 1.7, at: [0.3, 0.75], star: 0, rain: 0, fog: 360 },
  { top: 0x1d3145, low: 0x6f9099, sun: 0x6f9099, light: 0xb6d4e0, li: 0.9, sky: 0x9fc0d0, soil: 0x35505c, hi: 1.35, at: [0.3, 0.6], star: 0, rain: 1, fog: 190 },
  { top: 0x35206b, low: 0xff7d3e, sun: 0xffe08a, light: 0xff8a4c, li: 2.3, sky: 0x9a7ad8, soil: 0x7a3a3a, hi: 1.3, at: [0.42, 0.1], star: 0.35, rain: 0, fog: 330 },
  { top: 0x070b2a, low: 0x2a3f86, sun: 0xfdf6dc, light: 0x9db4ff, li: 1.25, sky: 0x6f86d8, soil: 0x1c2450, hi: 1.05, at: [0.46, 0.5], star: 1, rain: 0, fog: 330 },
  { top: 0x04061d, low: 0x43307f, sun: 0xfdf6dc, light: 0xa9b6ff, li: 1.2, sky: 0x7a80d8, soil: 0x2a2358, hi: 1.05, at: [0.5, 0.62], star: 1, rain: 0, fog: 330 },
];
const now = { top: C(0), low: C(0), sun: C(0), light: C(0), sky: C(0), soil: C(0), at: [0, 0] };
const mood = (p) => {
  const i = Math.min(STOPS - 2, Math.floor(p)), t = smooth(0.3, 0.92, p - i), a = DAY[i], b = DAY[i + 1];
  for (const k of ['top', 'low', 'sun', 'light', 'sky', 'soil']) now[k].copy(C(a[k])).lerp(C(b[k]), t);
  for (const k of ['li', 'hi', 'star', 'rain', 'fog']) now[k] = lerp(a[k], b[k], t);
  now.at = [lerp(a.at[0], b.at[0], t), lerp(a.at[1], b.at[1], t)];
};
const skyU = { top: { value: now.top }, low: { value: now.low }, sunC: { value: now.sun }, dir: { value: new THREE.Vector3() }, star: { value: 0 }, time: { value: 0 }, cloud: { value: 0 }, flash: { value: 0 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 48, 32), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 top, low, sunC, dir; uniform float star, time, cloud, flash;
    float h(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(vec3(i,1.)), h(vec3(i+vec2(1,0),1.)), f.x), mix(h(vec3(i+vec2(0,1),1.)), h(vec3(i+vec2(1,1),1.)), f.x), f.y); }
    void main(){ vec3 v = normalize(d); float y = max(v.y, 0.);
      vec3 c = mix(low, top, pow(smoothstep(0., .62, y), .72));
      vec2 q = v.xz / (y + .16) * 1.3 + vec2(time * .012, 0.);
      float f = n(q) * .55 + n(q * 2.1 + 4.) * .28 + n(q * 4.3) * .17;
      float a = smoothstep(.56 - cloud * .3, .72, f) * smoothstep(.0, .14, y);
      c = mix(c, mix(mix(low, vec3(1.), .55), mix(low, top, .55), cloud), a * mix(.8 * (1. - star), .85, cloud));
      float s = dot(v, dir); vec3 g = sunC * (pow(max(s, 0.), 380.) * .5 + pow(max(s, 0.), 26.) * .22) * (1. - cloud);
      c += g; c = mix(c, sunC, smoothstep(.9986, .9989, s) * (1. - cloud));
      vec3 cell = floor(v * 150.); float r = h(cell); vec3 o = fract(v * 150.) - .5;
      float river = exp(-pow((v.x * .62 + v.y * .7 - .28 + (n(v.xy * 5.) - .5) * .22) * 4.2, 2.));
      c += star * (step(.985 - river * .035, r) * smoothstep(.42, .0, length(o)) * (.55 + .45 * sin(time * 2. + r * 900.)) * smoothstep(.02, .2, v.y) + river * vec3(.16, .12, .27) * (.45 + n(v.xy * 13.)) );
      c += flash * vec3(.55, .62, .75) * (.35 + a);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
}));
sky.frustumCulled = false; scene.add(sky);

// Land ------------------------------------------------------------------
const r = rng(21), hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const ground = (x, z) => { const d = Math.max(0, Math.abs(z + 2) - 13), hills = smooth(0, 120, d) * 26 * vnoise(x * 0.02, z * 0.024) + smooth(0, 20, d) * vnoise(x * 0.09, z * 0.09) * 1.6; const s = sea(x); return lerp(hills, Math.abs(z) < 400 ? -16 : 0, s) - 0.35; };
{
  const g = new THREE.PlaneGeometry(1240, 250, 460, 92).rotateX(-Math.PI / 2); g.translate(END / 2, 0, -78);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), a = C(0), b = C(0);
  const tone = (x, z) => { // fields, then desert, coast, red earth, night grass
    const f = vnoise(Math.floor(x / 11) * 3.1, Math.floor((z + x * 0.2) / 9) * 2.7), dry = smooth(175, 215, x) * (1 - smooth(310, 335, x)), red = smooth(445, 480, x) * (1 - smooth(590, 640, x));
    a.set(f < 0.33 ? 0x7fae3e : f < 0.62 ? 0xa9c447 : f < 0.8 ? 0xe0b93a : 0x4f9450);
    a.lerp(b.set(f < 0.5 ? 0xe9b978 : 0xdca461), dry).lerp(b.set(f < 0.5 ? 0xb5603f : 0x9a7a3e), red); return a;
  };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, ground(x, z)); const q = tone(x, z), k = 0.9 + vnoise(x * 0.4, z * 0.4) * 0.2; c.set([q.r * k, q.g * k, q.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals();
  mesh(g, lam(0xffffff, { vertexColors: true })).castShadow = false;
}
const waterU = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), top: { value: now.top }, low: { value: now.low }, time: { value: 0 }, flash: skyU.flash };
const water = new THREE.Mesh(new THREE.PlaneGeometry(170, 330, 90, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: waterU, fog: true,
  vertexShader: `uniform float time; varying vec3 w; varying float hh; varying vec3 nn; varying float vFogDepth;
    void main(){ vec3 p = position; vec4 q = modelMatrix * vec4(p, 1.); float a = q.x*.22 + time*1.1, b = q.z*.3 - time*1.4, c = (q.x+q.z)*.55 + time*2.;
      hh = sin(a)*.5 + sin(b)*.55 + sin(c)*.2; q.y += hh; nn = normalize(vec3(-(cos(a)*.11 + cos(c)*.11), 1., -(cos(b)*.165 + cos(c)*.11))); w = q.xyz; vec4 mv = viewMatrix * q; vFogDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 top, low; uniform float time, flash; varying vec3 w; varying float hh; varying vec3 nn; uniform vec3 fogColor; uniform float fogNear, fogFar; varying float vFogDepth;
    void main(){ vec3 v = normalize(cameraPosition - w); float f = pow(1. - max(dot(normalize(nn), v), 0.), 2.2);
      vec3 c = mix(vec3(.012,.07,.1), mix(low, top, .15), f * .8 + .06); c += smoothstep(.72, 1.05, hh) * .24 * step(.35, fract(sin(dot(floor(w.xz*2.2), vec2(12.9,78.2)))*4375.5)); c += flash * .22;
      c = mix(c, fogColor, smoothstep(fogNear, fogFar, vFogDepth)); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
}));
water.position.set(BRIDGE, -6.2, -80); scene.add(water);

// Three ridges that follow the camera slowly, for depth.
const ridges = [[-190, 46, 0.35], [-250, 70, 0.55], [-320, 104, 0.72]].map(([z, h, far], k) => {
  const g = new THREE.PlaneGeometry(1500, 1, 260, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) > 0 ? h * (0.22 + 0.55 * vnoise(x * 0.011 + k * 9, k) + 0.23 * vnoise(x * 0.043, k * 5)) : -30; p.setY(i, y); }
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false })); m.position.z = z; scene.add(m); return [m, far];
});

// Track, poles and the bridge.
const inst = (g, m, list, shadow = true) => { const o = new THREE.InstancedMesh(g, m, list.length), t = new THREE.Object3D(); list.forEach(([x, y, z, s = 1, ry = 0, sy = s, rz = 0], i) => { t.position.set(x, y, z); t.scale.set(s, sy, s); t.rotation.set(0, ry, rz); t.updateMatrix(); o.setMatrixAt(i, t.matrix); }); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };
const span = (a, b, d, f) => { const o = []; for (let x = a; x <= b; x += d) o.push(f(x)); return o; };
mesh(box(1240, 0.5, 5), lam(0x9b8576), scene, END / 2, -0.2, 0);
inst(box(0.5, 0.16, 3.6), lam(0x6e4530), span(-150, END + 150, 1.35, (x) => [x, 0.12, 0]));
for (const z of [-1.05, 1.05]) mesh(box(1240, 0.2, 0.18), M.steel, scene, END / 2, 0.3, z);
inst(cyl(0.11, 9, 8), M.wood, span(-130, END + 60, 26, (x) => [x, 4, -5.2])); inst(box(0.14, 0.14, 2.2), M.wood, span(-130, END + 60, 26, (x) => [x, 7.7, -5.2]));
for (const z of [-6.1, -4.3]) { const pts = span(-130, END + 60, 2.6, (x) => new THREE.Vector3(x, 7.8 - Math.sin((((x + 130) % 26) / 26) * Math.PI) * 0.8, z)); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x2a1c30 }))); }
inst(box(3, 16, 4.2), lam(0xb9b2a6), span(BRIDGE - 66, BRIDGE + 66, 12, (x) => [x, -8.4, 0])); mesh(box(150, 0.9, 5.6), lam(0xc7c0b2), scene, BRIDGE, -0.62, 0);
{ const arc = new THREE.TorusGeometry(6, 0.45, 8, 20, Math.PI); inst(arc, lam(0xc7c0b2), [...span(BRIDGE - 60, BRIDGE + 60, 12, (x) => [x, -7, 2.5]), ...span(BRIDGE - 60, BRIDGE + 60, 12, (x) => [x, -7, -2.5])]); }

// Trees, palms, marigolds and grass.
const blob = (x, y, z, s, c) => paint(new THREE.IcosahedronGeometry(s, 1).translate(x, y, z), c);
const tree = mergeGeometries([paint(cyl(0.3, 3, 7, 0.2).translate(0, 1.5, 0), 0x7a4a34), blob(0, 4.2, 0, 1.9, 0x3f8f46), blob(1.3, 3.6, 0.4, 1.3, 0x57a648), blob(-1.2, 3.7, -0.3, 1.4, 0x2f7a45)]);
const palm = mergeGeometries([paint((() => { const g = cyl(0.26, 8, 7, 0.15).translate(0, 4, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (p.getY(i) / 8) ** 2 * 1.3); return g; })(), 0x9a6b45), ...Array.from({ length: 9 }, (_, k) => { const g = new THREE.PlaneGeometry(3.4, 0.75, 6, 2).rotateX(-Math.PI / 2).translate(1.7, 0, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 3.4; p.setY(i, Math.sin(x * 2.5) * 0.7 - x * x * 1.9 - Math.abs(p.getZ(i)) * 0.5); p.setZ(i, p.getZ(i) * (1 - x * 0.8)); } return paint(g.rotateY((k / 9) * 6.283).translate(1.3, 8, 0), k % 2 ? 0x2f8f4e : 0x49ab4c); })]);
const scatter = (n, z0, z1, ok) => { const o = []; let guard = 0; while (o.length < n && guard++ < n * 30) { const x = -110 + r() * (END + 220), z = z0 + r() * (z1 - z0); if (sea(x) < 0.02 && ok(x, z)) o.push([x, ground(x, z) - 0.1, z, 0.8 + r() * 0.8, r() * 6.28]); } return o; };
const clear = (x, z) => ![0, 1, 2, 4, 6].some((k) => Math.abs(x - k * GAP) < 40 && z > -46);
const leafy = lam(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
inst(tree, leafy, scatter(small ? 260 : 520, -120, -13, (x, z) => clear(x, z) && !(x > 190 && x < 320 && r() < 0.85)));
inst(palm, leafy, scatter(small ? 110 : 220, -80, -11, (x, z) => clear(x, z) && (r() < 0.35 || Math.abs(x - BRIDGE) < 110)));
const nearGrass = scatter(small ? 1500 : 4200, 5, 17, () => true).map(([x, y, z, k, a]) => [x, y, z, k * 0.62, a]);
inst(mergeGeometries([paint(new THREE.ConeGeometry(0.09, 1.1, 4).translate(0, 0.5, 0), 0x86b03c), paint(new THREE.ConeGeometry(0.08, 0.9, 4).rotateZ(0.35).translate(0.16, 0.4, 0), 0x6a9a3a), paint(new THREE.ConeGeometry(0.08, 0.8, 4).rotateZ(-0.4).translate(-0.15, 0.36, 0.05), 0xa3bf4a)]), leafy, nearGrass, false);
const rows = []; for (let i = 0; i < (small ? 1400 : 3400); i++) { const x = GAP - 58 + r() * 116, z = -11 - Math.floor(r() * 16) * 2.1 + r() * 0.5; rows.push([x, ground(x, z) + 0.5, z, 0.7 + r() * 0.7]); }
inst(mergeGeometries([blob(0, 0, 0, 0.36, 0xff9417), blob(0.42, 0.12, 0.2, 0.3, 0xffb81f), paint(cyl(0.3, 0.7, 5, 0.1).translate(0.1, -0.4, 0), 0x3d8a3f)]), leafy, rows, false);

// Stations --------------------------------------------------------------
const boards = [];
const board = (g, x, hi, en, w = 9) => {
  const t = tex(1024, 420, (c) => { c.fillStyle = '#ffce1f'; c.fillRect(0, 0, 1024, 420); c.lineWidth = 14; c.strokeStyle = '#1c1408'; c.strokeRect(22, 22, 980, 376); c.fillStyle = '#1c1408'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [s, y, max] of [[hi, 146, 150], [en, 298, 128]]) { let k = max; do c.font = `400 ${k}px "Yatra One", Mukta, sans-serif`; while (c.measureText(s).width > 880 && (k -= 6) > 40); c.fillText(s, 512, y); } });
  boards.push(t); const h = (w * 420) / 1024; for (const s of [-1, 1]) mesh(box(0.35, 6 + h, 0.35), M.black, g, x + s * w * 0.42, (6 + h) / 2 - 0.4, -6.3);
  return mesh(box(w, h, 0.3), [M.black, M.black, M.black, M.black, lam(0xffffff, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }), M.black], g, x, 5.7 + h / 2, -6);
};
const stop = (i) => { const g = new THREE.Group(); g.position.x = i * GAP; scene.add(g); return g; };
const platform = (g, w = 52) => { mesh(box(w, 1.2, 6), lam(0xd9c6ae), g, 0, 0.25, -6.6); mesh(box(w, 0.14, 0.5), M.yellow, g, 0, 0.9, -3.9); };
const updates = [];
{ // 0: a hand-painted film hoarding
  const g = stop(0); platform(g);
  const t2 = new Image(); t2.onload = () => t.redraw(); t2.src = new URL('../public/portrait.webp', import.meta.url).href;
  const t = tex(1100, 1000, (c, w, h) => { const q = c.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e5311d'); q.addColorStop(1, '#ff9a1f'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.save(); c.translate(w / 2, h * 0.46); for (let k = 0; k < 18; k++) { c.rotate((Math.PI * 2) / 18); c.fillStyle = '#ffd23f'; c.beginPath(); c.moveTo(0, 0); c.lineTo(1200, -95); c.lineTo(1200, 95); c.fill(); } c.restore(); if (t2.complete && t2.naturalWidth) c.drawImage(t2, w / 2 - 405, h - 850, 810, 850); c.fillStyle = '#7a0f2c'; c.fillRect(0, 0, w, 150); c.fillStyle = '#ffe9b8'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '400 118px "Yatra One", Mukta, sans-serif'; c.fillText('श्रेयश मिश्रा', w / 2, 82); });
  boards.push(t);
  const x = small ? -1 : 7; for (const s of [-1, 0, 1]) mesh(box(0.45, 17, 0.45), M.wood, g, x + s * 5.6, 7.5, -11.6); mesh(box(14.4, 13.2, 0.4), M.black, g, x, 11.6, -11.2); const face = mesh(new THREE.PlaneGeometry(13.8, 12.6), new THREE.MeshBasicMaterial({ map: t }), g, x, 11.6, -10.95); face.castShadow = false;
  for (let k = 0; k < 5; k++) mesh(ball(0.28), M.window, g, x - 5.6 + k * 2.8, 18.5, -10.6);
}
{ // 1: flower market round a lotus that opens
  const g = stop(1); platform(g); board(g, small ? -2 : -1, 'आर्टब्लूम', 'ArtBloom', 7.4);
  const lotus = new THREE.Group(); lotus.position.set(small ? 4 : 13, 1.4, -16); g.add(lotus); const petals = [];
  const shape = ball(1, 18, 14).scale(1.35, 4.3, 0.3).translate(0, 4, 0);
  for (const [n, open, s, m, off] of [[12, 1.28, 1.05, lam(0xff8fb4), 0], [10, 0.88, 1.08, lam(0xff5f93), 0.3], [8, 0.46, 1.02, lam(0xff3f7d), 0.1], [5, 0.16, 0.9, lam(0xffc0d4), 0.4]]) for (let k = 0; k < n; k++) { const a = new THREE.Group(), b = new THREE.Group(); a.rotation.y = (k / n) * 6.283 + off; a.scale.setScalar(s); a.add(b); b.position.z = 0.9; mesh(shape, m, b); lotus.add(a); petals.push([b, open, k / n]); }
  mesh(ball(1.4), glow(0xffc23a, 0.9), lotus, 0, 2.4, 0); mesh(cyl(5, 1.6, 40, 4), lam(0xf6e3c4), lotus, 0, -0.6, 0);
  const cloth = (a, b) => tex(256, 32, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? a : b; c.fillRect(k * 32, 0, 32, 32); } });
  [[-20, '#e23a22'], [-12.5, '#1f49c4'], [25, '#1f8f5a'], [33, '#e23a22']].forEach(([x, col], i) => { const s = new THREE.Group(); s.position.set(x, 0.8, -10.5); g.add(s); for (const sx of [-2.6, 2.6]) for (const sz of [-1.6, 1.6]) mesh(cyl(0.1, 4, 8), M.wood, s, sx, 2, sz); mesh(box(6.2, 0.16, 4.4), lam(0xffffff, { map: cloth(col, '#fff6e4') }), s, 0, 4.2, 0.2).rotation.x = 0.24; mesh(box(5.4, 1.1, 2.4), M.wood, s, 0, 0.6, 0.6); for (let k = 0; k < 7; k++) mesh(new THREE.IcosahedronGeometry(0.62, 1), lam([0xff9417, 0xffc21f, 0xff5f93, 0xffffff][(k + i) % 4]), s, -2.2 + k * 0.73, 1.45, 0.6 + (k % 2) * 0.5); });
  const beads = []; for (let q = 0; q < 6; q++) for (let k = 0; k <= 22; k++) beads.push([GAP - 25 + q * 9 + (k / 22) * 9, 8.4 - Math.sin((k / 22) * Math.PI) * 1.7, -9.4, 1]); inst(new THREE.IcosahedronGeometry(0.3, 1), lam(0xff9417), beads); inst(cyl(0.12, 9, 8), M.wood, Array.from({ length: 7 }, (_, q) => [GAP - 25 + q * 9, 4.2, -9.4]));
  updates.push([1, (p, { time }) => { petals.forEach(([b, o, q]) => { b.rotation.x = lerp(0.03, o, smooth(q * 0.15, 0.85 + q * 0.15, p)) + Math.sin(time * 1.2 + q * 20) * 0.025; }); lotus.rotation.y = time * 0.08; }]);
}
{ // 2: a blue city whose facades are interfaces
  const g = stop(2); platform(g); board(g, small ? -2 : -3, 'यूआई आर्टब्लूम', 'ui.artbloom', 8);
  const towers = [], pal = [['#2f6fe0', '#ffd23f'], ['#5aa2f2', '#ff5a36'], ['#1f49c4', '#ff7fa8'], ['#83bdf5', '#1f8f5a'], ['#f4e3c6', '#1f49c4']];
  const facade = ([a, b], seed) => tex(384, 512, (c) => { const q = rng(seed); c.fillStyle = a; c.fillRect(0, 0, 384, 512); const bx = (x, y, w, h, f, k = 8) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, k); c.fill(); };
    for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) { const x = 22 + col * 178, y = 20 + row * 124; bx(x, y, 160, 104, '#1a2350', [80, 80, 6, 6].map((v) => v * 0.35)); bx(x + 6, y + 6, 148, 92, '#fff3d2', 6); const k = (q() * 5) | 0; if (k === 0) for (let j = 0; j < 5; j++) { const h = 18 + q() * 52; bx(x + 16 + j * 27, y + 88 - h, 18, h, j % 2 ? b : '#1f49c4', 3); } if (k === 1) { c.lineWidth = 12; c.strokeStyle = b; c.beginPath(); c.arc(x + 46, y + 52, 26, -1.5, 2.6 + q()); c.stroke(); bx(x + 90, y + 34, 52, 9, '#1a2350', 4); bx(x + 90, y + 54, 36, 9, b, 4); } if (k === 2) { bx(x + 14, y + 16, 132, 44, b, 6); bx(x + 14, y + 70, 80, 9, '#1a2350', 4); } if (k === 3) for (let j = 0; j < 3; j++) { bx(x + 16, y + 18 + j * 25, 18, 18, b, 9); bx(x + 44, y + 22 + j * 25, 90 - j * 18, 9, '#1a2350', 4); } if (k === 4) for (let j = 0; j < 6; j++) bx(x + 14 + (j % 3) * 46, y + 14 + ((j / 3) | 0) * 38, 38, 30, j % 2 ? b : '#83bdf5', 5); } });
  const q = rng(5); for (let k = 0; k < 24; k++) { const back = (k / 8) | 0, col = k % 8, h = (col < 4 ? 4.5 + back * 1.6 + q() * 2.2 : 7 + back * 5.5 + q() * 5), w = 6.2, t = facade(pal[(k * 3 + back) % 5], k + 2), side = lam(pal[(k * 3 + back) % 5][0]), roof = lam(0xf4e3c6), b = new THREE.Group(); b.position.set(-22 + col * 6.9 + back * 1.4, 0, -13 - back * 7); g.add(b); mesh(box(w, h, 6), [side, side, roof, side, lam(0xffffff, { map: t }), side], b, 0, h / 2, 0); mesh(box(w + 0.4, 0.5, 6.4), roof, b, 0, h, 0); if (k % 3 === 0) { mesh(ball(1.5, 20, 10), roof, b, 0, h + 0.7, 0); mesh(new THREE.ConeGeometry(0.16, 1.3, 8), M.brass, b, 0, h + 2.6, 0); } else if (k % 3 === 1) mesh(box(2.2, 1.6, 2.2), side, b, 1.2, h + 0.9, 0); towers.push([b, k / 24 * 0.5]); }
  updates.push([2, (p) => towers.forEach(([b, lag]) => { const t = clamp((p - lag) / 0.5), e = 1 + 2 * (t - 1) ** 3 + (t - 1) ** 2; b.scale.y = Math.max(0.01, e); })]);
}
{ // 3: a diver rising out of the monsoon sea
  const g = stop(3); board(g, small ? -2 : -4.5, 'लोकल डाइव', 'Local Dive', 7.6);
  const d = new THREE.Group(); d.position.set(small ? 9 : 14, -4, -24); g.add(d); const brass = lam(0xe8983a), dark = lam(0xa9581f);
  mesh(ball(6.4, 40, 28), brass, d, 0, 8, 0); mesh(cyl(8.6, 2, 40, 5.4), dark, d, 0, 1.6, 0); mesh(cyl(10.5, 4, 40, 8.4), brass, d, 0, -1.2, 0);
  for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.283; mesh(ball(0.5, 12, 8), M.cream, d, Math.cos(a) * 9.2, 1.1, Math.sin(a) * 9.2); }
  mesh(new THREE.TorusGeometry(3.7, 0.7, 14, 44), dark, d, 0, 8.1, 5.7); mesh(new THREE.CircleGeometry(3.6, 40), glow(0xffdf8a, 1), d, 0, 8.1, 6.45).castShadow = false; for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(1.8, 0.5, 12, 30), dark, d, s * 6.1, 8.1, 0.4).rotation.y = Math.PI / 2;
  const a = new THREE.Shape([[-1.2, 2.1], [1.9, -0.6], [0.45, -0.75], [1.2, -2.2], [0.35, -2.6], [-0.35, -1.1], [-1.2, -1.9]].map(([x, y]) => new THREE.Vector2(x, y))); const arrow = mesh(new THREE.ExtrudeGeometry(a, { depth: 0.3, bevelEnabled: false }), M.black, d, 0, 8.2, 6.5);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(9, 40, 32, 1, true).translate(0, -20, 0).rotateX(-Math.PI / 2 + 0.18), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(0, 8.1, 6.5); d.add(beam);
  updates.push([3, (p, { time, pointer }) => { d.position.y = lerp(-20, small ? 3.5 : -0.8, smooth(0, 0.95, p)) + Math.sin(time * 0.9) * 0.5; d.rotation.set(Math.sin(time * 0.7) * 0.04 - pointer.sy * 0.12, -0.28 + pointer.sx * 0.4, Math.sin(time * 0.8) * 0.05); arrow.rotation.z = Math.sin(time * 1.6) * 0.1; beam.material.opacity = 0.1 + Math.sin(time * 7) * 0.01; }]);
}
{ // 4: a workshop town of pencil towers under strings of lamps
  const g = stop(4); platform(g); board(g, small ? -2 : -4, 'डिज़ाइन क्राफ्ट', 'Design Craft', 8);
  const towers = []; [[4, 13, 2.1, 0xe23a22, -17], [11.5, 18, 2.7, 0xffb81f, -21], [19, 12, 2, 0x1f8f8a, -16], [-13, 4.5, 1.5, 0xffb81f, -19], [-19.5, 6, 1.9, 0x6a45c9, -22], [27, 15, 2.2, 0xff5f93, -23]].forEach(([x, h, R, c, z], i) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); g.add(t); mesh(cyl(R, h, 6), lam(c), t, 0, h / 2, 0); mesh(cyl(R, R * 2.3, 6, R * 0.26), lam(0xf3cf9b), t, 0, h + R * 1.15, 0); mesh(cyl(R * 0.26, R * 0.65, 6, 0), M.black, t, 0, h + R * 2.6, 0); mesh(cyl(R * 1.12, 0.9, 24), M.brass, t, 0, 1.6, 0);
    for (let k = 0; k < Math.floor(h / 3); k++) for (const ang of [0, Math.PI / 3, -Math.PI / 3]) { const w = new THREE.Group(); w.rotation.y = ang; t.add(w); mesh(box(0.75, 1.25, 0.15), M.window, w, 0, 3.6 + k * 2.6, R * 0.87).castShadow = false; } towers.push([t, i * 0.09]);
  });
  const bulbs = []; for (let q = 0; q < 7; q++) for (let k = 0; k <= 14; k++) bulbs.push([4 * GAP - 28 + q * 8.5 + (k / 14) * 8.5, 9.4 - Math.sin((k / 14) * Math.PI) * 1.9, -9.6, 1]); inst(ball(0.17, 10, 8), M.window, bulbs, false); inst(cyl(0.12, 10, 8), M.black, Array.from({ length: 8 }, (_, q) => [4 * GAP - 28 + q * 8.5, 4.6, -9.6]));
  updates.push([4, (p) => towers.forEach(([t, lag]) => { const k = clamp((p - lag) / 0.5), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; t.position.y = lerp(-26, 0, e); })]);
}
let lanterns; {
  const g = stop(6), stone = lam(0xc98a6a), trim = lam(0xf6dcb0); platform(g, 80);
  mesh(box(58, 12, 8), stone, g, 2, 6, -16); mesh(box(60, 0.9, 9), trim, g, 2, 12.2, -16); mesh(box(14, 20, 10), stone, g, 2, 10, -16); mesh(box(15, 1, 11), trim, g, 2, 20.3, -16);
  const dome = (x, y, R, z = -16) => { mesh(cyl(R * 0.96, R * 0.7, 28), trim, g, x, y + R * 0.3, z); mesh(ball(R, 32, 20).scale(1, 1.18, 1), lam(0xe9b98c), g, x, y + R * 1.05, z); mesh(new THREE.ConeGeometry(R * 0.12, R * 0.9, 8), M.brass, g, x, y + R * 2.55, z); }; dome(2, 20.5, 5); for (const x of [-26, 30]) { mesh(box(6, 16, 9), stone, g, x, 8, -16); dome(x, 16, 2.6); } for (const x of [-12, 16]) dome(x, 12.4, 1.9);
  const arch = new THREE.Shape(); arch.moveTo(-1, 0); arch.lineTo(-1, 3); arch.quadraticCurveTo(-0.9, 4.3, 0, 5); arch.quadraticCurveTo(0.9, 4.3, 1, 3); arch.lineTo(1, 0); const ag = new THREE.ShapeGeometry(arch, 10); for (let k = 0; k < 14; k++) { const x = -21.5 + k * 3.6; if (Math.abs(x - 2) < 6.6) continue; mesh(ag, M.window, g, x, 2, -11.94).castShadow = false; mesh(new THREE.CircleGeometry(0.75, 20), M.window, g, x, 9.8, -11.94).castShadow = false; } const big = mesh(ag, M.window, g, 2, 1.4, -10.94); big.scale.set(3, 1.9, 1); big.castShadow = false;
  const clock = tex(256, 256, (c) => { c.fillStyle = '#fff6e4'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#1c1408'; c.lineWidth = 10; c.stroke(); for (let k = 0; k < 12; k++) { c.save(); c.translate(128, 128); c.rotate((k * Math.PI) / 6); c.fillStyle = '#1c1408'; c.fillRect(-4, -112, 8, 20); c.restore(); } c.lineCap = 'round'; for (const [a, l, w] of [[-0.9, 58, 14], [1.05, 88, 9]]) { c.lineWidth = w; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); c.stroke(); } }); mesh(new THREE.CircleGeometry(2.4, 40), new THREE.MeshBasicMaterial({ map: clock }), g, 2, 16.4, -10.9).castShadow = false;
  const n = small ? 70 : 150; lanterns = { o: new THREE.InstancedMesh(mergeGeometries([paint(cyl(0.55, 1.5, 8, 0.8), 0xff9a3a), paint(cyl(0.5, 0.12, 8), 0xfff0b0).translate(0, -0.75, 0)]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), n), s: Array.from({ length: n }, () => [r(), r(), r(), r()]) }; lanterns.o.frustumCulled = false; scene.add(lanterns.o);
}

// The train -------------------------------------------------------------
const train = new THREE.Group(); scene.add(train);
const wheels = [], wheelG = mergeGeometries([paint(new THREE.TorusGeometry(0.86, 0.13, 8, 28), 0x221a2b), paint(cyl(0.2, 0.3, 12).rotateX(Math.PI / 2), 0xf0a92c), ...Array.from({ length: 5 }, (_, k) => paint(box(0.1, 1.7, 0.08).rotateZ((k * Math.PI) / 5), 0xe23a22))]), wheelM = lam(0xffffff, { vertexColors: true });
const wheel = (g, x, s) => { for (const z of [-1.25, 1.25]) { const w = mesh(wheelG, wheelM, g, x, s + 0.38, z); w.scale.setScalar(s); wheels.push([w, s]); } };
const loco = new THREE.Group(); train.add(loco); const side = (g, m, x, y, z) => mesh(g, m, loco, x, y, z);
side(cyl(1.32, 7.2, 32).rotateZ(Math.PI / 2), M.maroon, -1, 3.1, 0); side(cyl(1.38, 1.5, 32).rotateZ(Math.PI / 2), M.black, 3, 3.1, 0); side(cyl(1.1, 0.16, 32).rotateZ(Math.PI / 2), M.brass, 3.8, 3.1, 0); for (const x of [-3.6, -1.5, 0.6, 2.2]) side(new THREE.TorusGeometry(1.34, 0.07, 8, 36).rotateY(Math.PI / 2), M.brass, x, 3.1, 0);
side(box(9.6, 0.35, 2.9), M.black, -0.9, 1.75, 0); side(cyl(0.42, 1.7, 20, 0.58), M.black, 2.9, 5.1, 0); side(new THREE.TorusGeometry(0.58, 0.09, 8, 24).rotateX(Math.PI / 2), M.brass, 2.9, 5.95, 0); side(ball(0.62), M.brass, 0.4, 4.4, 0); side(cyl(0.3, 0.8, 16), M.brass, -1.6, 4.6, 0);
side(box(2.7, 3.5, 3), M.maroon, -5, 3.6, 0); side(box(3.4, 0.25, 3.5), M.cream, -5.1, 5.5, 0); for (const z of [-1.52, 1.52]) side(box(1.3, 1.2, 0.06), M.window, -5, 4.2, z); side(new THREE.ConeGeometry(1.5, 1.6, 4).rotateY(Math.PI / 4).rotateZ(-Math.PI / 2).scale(1, 0.75, 1), M.red, 4.6, 1.15, 0); side(box(0.3, 0.5, 2.9), M.red, 4.1, 1.7, 0);
side(cyl(0.42, 0.4, 24).rotateZ(Math.PI / 2), glow(0xfff2c0), 3.7, 4.75, 0); for (const x of [2.1, 0.1, -1.9]) wheel(loco, x, 1.05); wheel(loco, -4.6, 0.75); const rods = [-1.45, 1.45].map((z) => side(box(4.6, 0.2, 0.12), M.brass, 0.1, 1.4, z));
const beam = new THREE.Mesh(new THREE.ConeGeometry(7, 46, 32, 1, true).translate(0, -23, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); beam.position.set(3.9, 4.75, 0); beam.rotation.z = -0.06; loco.add(beam);
const coach = (x, main, len = 9.6) => { const g = new THREE.Group(); g.position.x = x; train.add(g); mesh(box(len, 1.5, 2.9), main, g, 0, 2.2, 0); mesh(box(len, 1.35, 2.86), M.cream, g, 0, 3.6, 0); mesh(cyl(1.62, len + 0.4, 24).rotateZ(Math.PI / 2).scale(1, 0.42, 1), M.black, g, 0, 4.3, 0); mesh(box(len, 0.14, 2.98), M.brass, g, 0, 2.95, 0); for (let k = 0; k < 6; k++) for (const z of [-1.45, 1.45]) mesh(box(0.95, 0.85, 0.06), M.window, g, -len / 2 + 1 + k * 1.52, 3.62, z).castShadow = false; for (const s of [-1, 1]) { wheel(g, s * 3.6, 0.6); wheel(g, s * 2.2, 0.6); } return g; };
coach(-11.8, M.blue); coach(-22.2, M.blue);
const wagons = openSource.flatMap((o, j) => o.pulls.map((p) => [p, j])).map(([p, j], k) => {
  const g = new THREE.Group(), base = -31.2 - k * 7.1; train.add(g); const m = j ? M.red : M.blue; const t = tex(512, 128, (c) => { c.clearRect(0, 0, 512, 128); c.fillStyle = '#fff6e4'; c.font = '700 92px Mukta, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`#${p.number}`, 256, 70); }); boards.push(t);
  mesh(box(6.2, 2, 2.9), m, g, 0, 2.2, 0); mesh(box(6.4, 0.18, 3), M.cream, g, 0, 3.2, 0); for (const z of [1.47, -1.47]) { const l = mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshBasicMaterial({ map: t, transparent: true }), g, 0, 2.2, z); l.castShadow = false; if (z < 0) l.rotation.y = Math.PI; } for (let q = 0; q < 6; q++) mesh(new THREE.IcosahedronGeometry(0.72, 1), glow(j ? 0xff9a3a : 0x7fc4ff, 0.9), g, -2.3 + q * 0.92, 3.35 + (q % 2) * 0.22, (q % 3 - 1) * 0.6).castShadow = false; for (const s of [-1, 1]) wheel(g, s * 2, 0.6); return [g, base, k];
});

// Steam, rain, birds and fireflies ---------------------------------------
const PUFFS = small ? 60 : 120, steam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), lam(0xffffff, { transparent: true, opacity: 0.86, emissive: 0xffffff, emissiveIntensity: 0.12 }), PUFFS), puffs = Array.from({ length: PUFFS }, () => ({ life: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, s: 1 })); steam.frustumCulled = false; scene.add(steam); let nextPuff = 0;
const puff = (x, y, z, s, vy = 3.2) => Object.assign(puffs[nextPuff++ % PUFFS], { life: 0, x, y, z, vx: 0.9 + (Math.random() - 0.5), vy: vy + Math.random(), s: s * (0.7 + Math.random() * 0.6) });
const drops = small ? 700 : 1600, rainG = new THREE.BufferGeometry(), rp = new Float32Array(drops * 6), re = new Float32Array(drops * 2); for (let i = 0; i < drops; i++) { const a = [r() * 90, r() * 50, r() * 60]; rp.set([...a, ...a], i * 6); re[i * 2 + 1] = 1; } rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rainG.setAttribute('end', new THREE.BufferAttribute(re, 1));
const rainU = { time: { value: 0 }, at: { value: new THREE.Vector3() }, amount: { value: 0 } }, rain = new THREE.LineSegments(rainG, new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false, vertexShader: 'attribute float end; uniform float time; uniform vec3 at; void main(){ vec3 p = position; p.y -= time * 46.; p.x -= time * 9.; vec3 b = vec3(90., 50., 60.); p = mod(p - at, b) - b * .5 + at; p += end * vec3(.28, 1.5, 0.); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }', fragmentShader: 'uniform float amount; void main(){ gl_FragColor = vec4(.82, .92, 1., .34 * amount); }' })); rain.frustumCulled = false; scene.add(rain);
const birdG = new THREE.BufferGeometry(); birdG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0.18, 0, 0, -0.18, 1, 0.3, -0.25, 0, 0, 0.18, -1, 0.3, -0.25, 0, 0, -0.18]), 3)); const birds = new THREE.InstancedMesh(birdG, new THREE.MeshBasicMaterial({ color: 0x2a1238, side: THREE.DoubleSide }), 26), flock = Array.from({ length: 26 }, () => [r(), r(), r(), r()]); birds.frustumCulled = false; scene.add(birds);
const flies = new THREE.InstancedMesh(ball(0.09, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe88a }), 90), fly = Array.from({ length: 90 }, () => [r(), r(), r(), r()]); flies.frustumCulled = false; scene.add(flies);

const sound = soundToggle((ctx, out) => {
  const noise = noiseBuffer(ctx, 3), white = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); white.getChannelData(0).forEach((_, i, a) => { a[i] = Math.random() * 2 - 1; });
  const wet = ctx.createBufferSource(), rg = ctx.createGain(), rf = ctx.createBiquadFilter(); wet.buffer = white; wet.loop = true; rf.type = 'lowpass'; rf.frequency.value = 2600; rg.gain.value = 0; wet.connect(rf).connect(rg).connect(out); wet.start();
  const hit = (buf, freq, long, vol) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + long); s.connect(f).connect(g).connect(out); s.start(0, Math.random()); s.stop(ctx.currentTime + long); };
  return { chuff: () => hit(noise, 260, 0.26, 1.3), rain: (v) => rg.gain.setTargetAtTime(v * 0.07, ctx.currentTime, 0.3), whistle: () => [622, 740, 932].forEach((q) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(q * 0.94, t); o.frequency.linearRampToValueAtTime(q, t + 0.15); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.08); g.gain.setValueAtTime(0.09, t + 0.8); g.gain.linearRampToValueAtTime(0, t + 1.2); o.connect(g).connect(out); o.start(t); o.stop(t + 1.25); }) };
});

// Camera: a rest at every stop and a swoop between. Eye and target are relative
// to the engine. [at, ex, ey, ez, tx, ty, tz, still]
const rest = (i, ...v) => [[i, ...v, 1], [i + 0.3, ...v, 1]];
const KEYS = [
  ...rest(0, 0, 4.6, 27, 0.5, 8, -4), [0.62, 17, 3, 9, -5, 4.4, -1],
  ...rest(1, 1, 5.5, 29, 2.5, 8.6, -6), [1.62, -30, 21, 26, 6, 3, -8],
  ...rest(2, 0, 5.4, 30, 1.5, 9.6, -8), [2.62, 21, 5.4, 8, -4, 4.8, -4],
  ...rest(3, 0, 4.4, 29, 2.5, 8.2, -8), [3.62, -21, 6.5, 8.5, 16, 5, -6],
  ...rest(4, 0, 5.4, 30, 1.5, 9.6, -8), [4.55, -26, 12, 22, 4, 3, -2],
  ...rest(5, 15, 8, 21, -15, 11.5, -2), [5.6, -58, 14, 26, -8, 4, -3],
  [6, 0, 6, 39, 1.5, 12.5, -8, 1], [6.5, 0, 6, 39, 1.5, 12.5, -8, 1],
];
const cam = (p, out) => { let k = 0; while (k < KEYS.length - 2 && p > KEYS[k + 1][0]) k++; const a = KEYS[k], b = KEYS[k + 1], h = b[0] - a[0], t = clamp((p - a[0]) / h), t2q = t * t, t3 = t2q * t; const slope = (q, j) => (KEYS[q][7] || !KEYS[q + 1] ? 0 : (KEYS[q + 1][j] - KEYS[q - 1][j]) / (KEYS[q + 1][0] - KEYS[q - 1][0])); for (let j = 1; j <= 6; j++) out[j - 1] = (2 * t3 - 3 * t2q + 1) * a[j] + (t3 - 2 * t2q + t) * h * slope(k, j) + (-2 * t3 + 3 * t2q) * b[j] + (t3 - t2q) * h * slope(k + 1, j); return out; };
const place = (p) => { const i = Math.min(STOPS - 1, Math.floor(p)); return (i + (i < STOPS - 1 ? smooth(0.24, 1, p - i) : 0)) * GAP; };

const view = [], look = new THREE.Vector3(), eye = new THREE.Vector3(), o = new THREE.Object3D(), tint = C(0), white = C(0xffffff);
let lastX = 0, puffAt = 0, bolt = 0, nextBolt = 3, whistle = 0, chuff = 0, dark = null;
const update = (state) => {
  const { pos, time, dt, pointer } = state; mood(pos);
  const X = place(pos), v = (X - lastX) / Math.max(dt, 0.001), speed = Math.min(60, Math.abs(v)); lastX = X;
  train.position.set(X, Math.sin(time * 9) * 0.012 * Math.min(1, speed / 10), 0);
  wheels.forEach(([w, s]) => { w.rotation.z = -X / s; }); rods.forEach((q, k) => { const a = -X / 1.05 + k * 1.57; q.position.set(0.1 + Math.cos(a) * 0.5, 1.4 + Math.sin(a) * 0.5, q.position.z); });
  wagons.forEach(([g, base, k]) => { const t = smooth(4.42 + k * 0.032, 4.66 + k * 0.032, pos); g.visible = t > 0.001; g.position.x = base - (1 - t) * 120; });
  updates.forEach(([i, f]) => { if (Math.abs(pos - i) < 0.95) f(smooth(-0.42, 0.02, pos - i), state); });

  cam(pos, view); const back = small ? 1.12 : Math.max(1, 1.55 / camera.aspect);
  look.set(X + view[3], view[4] + (small ? 6 : 0), view[5]); eye.set(X + view[0], view[1], view[2]); eye.sub(look).multiplyScalar(back).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -pointer.sx * 0.1).add(look); eye.y += pointer.sy * 1.3;
  eye.y = Math.max(eye.y, 1.6); camera.position.copy(eye); camera.lookAt(look);

  // Weather and light.
  if (now.rain > 0.6 && !reduced) { nextBolt -= dt; if (nextBolt < 0) { bolt = 0.75; nextBolt = 5 + Math.random() * 5; } } bolt *= Math.exp(-dt * 5);
  skyU.time.value = waterU.time.value = time; skyU.star.value = now.star; skyU.cloud.value = now.rain; skyU.flash.value = bolt * now.rain; sky.position.copy(eye).setY(0);
  const [az, el] = now.at; skyU.dir.value.set(Math.sin(az), el, -Math.cos(az)).normalize();
  scene.fog.color.copy(now.low); scene.fog.far = now.fog; scene.fog.near = now.fog * 0.16; waterU.fogColor.value.copy(now.low); waterU.fogNear.value = scene.fog.near; waterU.fogFar.value = now.fog;
  hemi.color.copy(now.sky); hemi.groundColor.copy(now.soil); hemi.intensity = now.hi + bolt * now.rain; sun.color.copy(now.light); sun.intensity = now.li; sun.target.position.set(X, 0, -4); sun.position.set(X - 28 + az * 40, 26 + el * 38, 34);
  ridges.forEach(([m, far]) => { m.position.x = eye.x * (0.3 + far * 0.6) + 60; m.material.color.copy(now.top).lerp(now.low, 0.35 + far * 0.6).multiplyScalar(0.86 + far * 0.12); });
  water.visible = Math.abs(X - BRIDGE) < 200; rainU.time.value = time; rainU.amount.value = now.rain; rainU.at.value.copy(eye).add(o.position.set(0, 0, -14)); rain.visible = now.rain > 0.02; beam.material.opacity = 0.07 * smooth(2.5, 3, pos);
  sound.call('rain', now.rain); chuff += speed * dt; if (chuff > 3.3) { chuff = 0; sound.call('chuff'); }

  // Steam.
  puffAt -= dt * (1 + speed * 0.28); if (puffAt < 0 && !reduced) { puffAt = 0.36; puff(X + 2.9, 6.3, 0, speed < 4 ? 0.26 : 0.55); if (speed < 4) puffs[(nextPuff - 1) % PUFFS].life = 1.7; if (speed < 4 && Math.random() < 0.3) puff(X + 3.4, 1.2, 1.9, 0.4, 0.5); }
  whistle -= dt; if (whistle > 0) for (let k = 0; k < 2; k++) puff(X - 1.6 + (Math.random() - 0.5) * 0.4, 5.2, 0, 0.5, 9);
  puffs.forEach((q, i) => { q.life += dt; const l = q.life / 3.2; if (l >= 1) o.scale.setScalar(0.0001); else { q.x += q.vx * dt; q.y += q.vy * dt; q.vy *= Math.exp(-dt * 0.8); o.position.set(q.x, q.y, q.z); o.rotation.set(i, l * 2, i * 2); o.scale.setScalar(q.s * (0.5 + l * 2.1) * (1 - smooth(0.55, 1, l))); } o.updateMatrix(); steam.setMatrixAt(i, o.matrix); }); steam.instanceMatrix.needsUpdate = true; steam.material.color.copy(white).lerp(tint.copy(now.low), 0.35); steam.material.emissive.copy(now.low);

  const day = 1 - smooth(2.45, 2.8, pos); birds.visible = day > 0; if (day > 0) { flock.forEach(([a, b, c, d], i) => { o.position.set(X - 60 + ((a * 120 + time * (5 + b * 2)) % 120), 17 + b * 11 + Math.sin(time + d * 9), -24 - c * 34); o.rotation.set(0, Math.PI / 2, 0); o.scale.set(1, 1 + Math.sin(time * 9 + d * 30) * 2.4, 1).multiplyScalar(0.9); o.updateMatrix(); birds.setMatrixAt(i, o.matrix); }); birds.instanceMatrix.needsUpdate = true; }
  const dim = smooth(4.4, 4.8, pos); flies.visible = dim > 0; if (dim > 0) { fly.forEach(([a, b, c, d], i) => { o.position.set(Math.floor((X + 40) / 80) * 80 - 80 + a * 160 + Math.sin(time * 0.7 + d * 20) * 2, 0.8 + b * 4 + Math.sin(time * 1.1 + a * 30) * 0.6, 7 - c * 34); o.rotation.set(0, 0, 0); o.scale.setScalar(dim * Math.max(0.05, Math.sin(time * 1.6 + d * 40))); o.updateMatrix(); flies.setMatrixAt(i, o.matrix); }); flies.instanceMatrix.needsUpdate = true; }
  const up = smooth(5.6, 6, pos); lanterns.o.visible = up > 0; if (up > 0) { lanterns.s.forEach(([a, b, c, d], i) => { const t = (b + time * (0.008 + d * 0.01)) % 1; o.position.set(END - (small ? 40 : 20) + a * 95 + Math.sin(time * 0.5 + d * 20) * 1.4, 8 + t * 62, -30 - c * 70); o.rotation.set(Math.sin(time + a * 9) * 0.1, 0, Math.cos(time * 0.8 + c * 9) * 0.1); o.scale.setScalar(up * (0.8 + d * 0.8) * Math.min(1, (1 - t) * 6)); o.updateMatrix(); lanterns.o.setMatrixAt(i, o.matrix); }); lanterns.o.instanceMatrix.needsUpdate = true; }

  const night = pos > 2.6; if (night !== dark) { dark = night; document.documentElement.style.setProperty('--ink', night ? '#fff6e4' : '#2a1238'); }
  renderer.render(scene, camera);
};
const { onPress } = run({ update, sections, navLinks, renderer, resize: (w, h) => { camera.aspect = w / h; camera.updateProjectionMatrix(); } });
onPress(() => { whistle = 0.7; sound.call('whistle'); });
Promise.all([document.fonts.load('400 100px "Yatra One"', 'आर्टब्लूम ArtBloom'), document.fonts.load('700 90px Mukta', '#0123456789')]).catch(() => {}).then(() => boards.forEach((t) => t.redraw()));

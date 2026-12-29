// What stands in the rooms: pictures, words, the switch, the merging lines.
import * as THREE from 'three';
import scene from './building/scene.json';
import { glow } from './building.js';
import { at } from './path.js';
import { openSource, pullUrl } from './data/openSource.js';
import { skills } from './data/skills.js';

const media = import.meta.glob('./media/*.webp', { eager: true, query: '?url', import: 'default' });
export const pic = (n) => media[`./media/${n}.webp`];
const FONT = '"Familjen Grotesk", "Helvetica Neue", Arial, sans-serif';
const PROMPTS = {
  'hero-306': 'An aerial shot of a crystal clear turquoise cenote in Tulum',
  'hero-266': 'A watercolor of a peaceful Japanese zen garden in autumn',
  'hero-296': 'A cyberpunk samurai with a glowing katana, 90s retro anime',
  'hero-29': 'Product photograph of a slim unbranded aluminium soda can',
};
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Words painted on a wall in light -------------------------------------------
const wrap = (c, text, w) => { const out = []; let line = ''; text.split(' ').forEach((q) => { const n = line ? `${line} ${q}` : q; if (line && c.measureText(n).width > w) { out.push(line); line = q; } else line = n; }); out.push(line); return out; };
export function words(blocks, { w, h, px = 256, align = 'left', color = '#fff', bright = 1 }) {
  const cv = document.createElement('canvas'), k = Math.min(px, 2048 / Math.max(w, h)); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 8;
  const draw = (list, middle) => {
    c.clearRect(0, 0, cv.width, cv.height); c.fillStyle = '#fff'; c.textBaseline = 'alphabetic'; c.textAlign = align; const x = align === 'center' ? cv.width / 2 : 4; let y = 0; if (middle) { c.font = `${list[0].weight ?? 700} ${list[0].size * k}px ${FONT}`; const n = wrap(c, list[0].t, cv.width - 8).length; y = (cv.height - n * list[0].size * k * list[0].lead) / 2 - list[0].size * k * 0.12; }
    list.forEach(({ t, size, weight = 700, lead = 1, gap = 0, fit }) => {
      let s = size * k; c.font = `${weight} ${s}px ${FONT}`; if (fit) { const m = c.measureText(t).width; s *= (cv.width - 8) / m; c.font = `${weight} ${s}px ${FONT}`; }
      (fit ? [t] : wrap(c, t, cv.width - 8)).forEach((l) => { y += s * lead * (y === 0 ? 0.86 / lead : 1); c.fillText(l, x, y); }); y += gap * k;
    }); tex.needsUpdate = true;
  };
  draw(blocks);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: tex }, c: { value: new THREE.Color(color).multiplyScalar(bright) }, show: { value: 1 }, a: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D t; uniform vec3 c; uniform float show, a; varying vec2 v; void main(){ float m = texture2D(t, v).a * a * smoothstep(0., .12, show * 1.12 - v.x); if (m < .003) discard; gl_FragColor = vec4(c, m); }',
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.renderOrder = 2; m.userData.draw = draw; return m;
}
const face = (o, p, n) => { o.position.copy(p); o.rotation.y = Math.atan2(n[0], -n[1]); return o; };

// Pictures. ArtBloom's resolve out of noise the way a model makes them;
// ui.artbloom's pages arrive in pieces and snap together.
const pictureMaterial = (kind) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { map: { value: null }, has: { value: 0 }, t: { value: 0 }, time: glow.time, power: glow.power, x: { value: 0 }, asp: { value: 1 }, seed: { value: Math.random() * 99 }, hover: { value: 0 }, bright: { value: 1 } },
  vertexShader: `attribute float part; uniform float t, time, hover; varying vec2 v; void main(){ v = uv; vec3 p = position;
    ${kind === 'ui' ? 'float k = 1. - t, s = mod(part, 2.) * 2. - 1.; p.z += k * k * (1.1 + part * .5); p.x += s * k * k * (1.2 + part * .22); p.y += k * k * (part - 2.5) * .16; p.z += hover * .12;' : ''}
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
  fragmentShader: `uniform sampler2D map; uniform float has, t, time, power, asp, seed, x, bright, hover; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + seed) * 43758.5453); }
    void main(){
      float on = clamp((power * 230. - x) / 9., 0., 1.);
      if (!gl_FrontFacing) { gl_FragColor = vec4(vec3(.012), 1.); return; }
      ${kind === 'ui' ? 'vec3 c = mix(vec3(.05), texture2D(map, v).rgb, has);' : `
      float k = clamp(t, 0., 1.) * has, cells = exp2(mix(3.7, 8.6, smoothstep(0., .86, k))); vec2 g = vec2(cells, cells / asp), q = (floor(v * g) + .5) / g;
      vec2 u = mix(q, v, smoothstep(.72, .98, k)); vec3 c = textureLod(map, u, (1. - k) * 6.5).rgb;
      float tick = floor(time * 9.); vec2 id = floor(v * g); vec3 own = mix(vec3(.16), textureLod(map, vec2(.5), 9.).rgb, has); float n1 = h(id + tick); vec3 n = own * (.25 + 2.1 * n1 * n1) + .05 * vec3(h(id + tick + 17.), n1, h(id + tick + 41.));
      c = mix(mix(n, c * (.5 + n1), .6 * has), c, smoothstep(.12, .9, k));`}
      gl_FragColor = vec4(c * (1.02 + hover * .15) * bright * on, 1.);
    }`,
});
const sheet = (w, h, kind) => { const g = new THREE.BufferGeometry(), n = kind === 'ui' ? 6 : 1, p = [], u = [], a = [], ix = []; for (let i = 0; i < n; i++) { const y0 = i / n, y1 = (i + 1) / n; [[0, y0], [1, y0], [1, y1], [0, y1]].forEach(([x, y]) => { p.push((x - 0.5) * w, (y - 0.5) * h, 0); u.push(x, y); a.push(i); }); const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('part', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(ix); return g; };

export function buildExhibits(rooms, texture) {
  const ticks = [], hits = [], pics = [], put = (i, o) => { rooms[i].things.add(o); return o; };

  scene.panels.forEach((q) => {
    const m = put(q.room, new THREE.Mesh(sheet(q.w, q.h, q.kind), pictureMaterial(q.kind))), u = m.material.uniforms; face(m, new THREE.Vector3(q.at[0], q.at[2], -q.at[1]), q.n); u.x.value = q.at[0]; u.asp.value = q.w / q.h; if (q.kind === 'cert' || q.kind === 'craft') u.t.value = 1;
    const o = { q, m, u, t: 0, load: () => { if (o.asked) return; o.asked = true; texture(pic(q.img)).then((t) => { u.map.value = t; u.has.value = 1; }); } }; pics.push(o);
    if (q.kind === 'ui') { hits.push({ m, url: `https://ui.artbloom.tech/artbloom/templates/${q.name}` }); }
    let line = null; if (PROMPTS[q.img]) { line = put(q.room, words([{ t: PROMPTS[q.img], size: 0.33, lead: 1.08 }], { w: 3.3, h: 1.5, bright: 1.25 })); face(line, m.position.clone().add(new THREE.Vector3(q.n[0] * 1.1, -0.55, -q.n[1] * 1.1)), q.n); }
    const range = { hero: [3.1, 12], wall: [5.4, 13], ui: [3.2, 9.5] }[q.kind];
    ticks.push((dt, cam, S) => {
      const d = m.position.distanceTo(cam.position); if (d < 34) o.load(); if (!range) return;
      // Hero pictures are only big enough to fill the wall, so they finish early
      const goal = S.rise > 0 ? 1 : 1 - smooth(range[0] + (q.kind === 'hero' ? 1.7 : 0.6), range[1], d); o.t += (goal - o.t) * Math.min(1, dt * 5); u.t.value = o.t; m.visible = d > (q.kind === 'ui' ? 0.9 : 0.3);
      if (line) { line.material.uniforms.show.value = smooth(0.02, 0.4, o.t); line.material.uniforms.a.value = 1 - smooth(0.62, 0.86, o.t); line.visible = o.t < 0.88 && S.rise === 0; }
    });
  });

  // S: the person whose site this is
  const manMat = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { map: { value: null }, tint: { value: new THREE.Vector3(1.0, 0.62, 0.5) }, power: glow.power, has: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; uniform vec3 tint; uniform float power, has, a; varying vec2 v; void main(){ vec4 c = texture2D(map, v); if (c.a * a < .02) discard; vec3 k = mix(vec3(1.), tint, .45 * (1. - smoothstep(.0, .75, v.y)) + .12); gl_FragColor = vec4(c.rgb * k * 1.12 * smoothstep(.02, .14, power), c.a * has * a); }' });
  const man = put(0, new THREE.Mesh(new THREE.PlaneGeometry(scene.man.h * (904 / 1400), scene.man.h), manMat)); man.position.set(scene.man.at[0], scene.man.h / 2 - 0.012, -scene.man.at[1]); man.renderOrder = 3; texture(pic('me')).then((t) => { manMat.uniforms.map.value = t; manMat.uniforms.has.value = 1; });
  ticks.push((dt, cam) => { const dx = cam.position.x - man.position.x, dz = cam.position.z - man.position.z; man.rotation.y = clamp(Math.atan2(dx, dz), -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5); manMat.uniforms.a.value = smooth(0.9, 1.9, Math.hypot(dx, dz)); });
  const name = put(0, words([{ t: 'Shreyash', size: 1, fit: true }, { t: 'Mishra', size: 1, fit: true, lead: 0.96 }], { w: 5.3, h: 3.75, px: 380, bright: 1.7 })); face(name, at(0, 21.95, 3, 3.5), [-1, 0]);
  const role1 = put(0, words([{ t: 'Full stack developer', size: 1, fit: true }, { t: 'and AI engineer', size: 1, fit: true, lead: 1.02 }], { w: 4.9, h: 1.7, px: 400, bright: 1.35 })); face(role1, at(0, 19.35, 0.03, 3.05), [0, 1]);
  const now = put(0, words([{ t: 'Six rooms of work. Walk through.', size: 0.86, lead: 0.98 }], { w: 5, h: 3.6, bright: 1.2 })); face(now, at(0, 19, 20.96, 3.3), [0, -1]);
  ticks.push((dt, cam, S) => { const p = S.power; name.material.uniforms.show.value = smooth(0.06, 0.32, p); role1.material.uniforms.show.value = smooth(0.2, 0.5, p); });

  // E: a real light switch, and what the dark shows
  const sw = new THREE.Group(), [sx, sy, sz] = scene.switch.at; sw.position.set(sx - 0.09, sz - 0.15, -sy); sw.scale.setScalar(0.8); sw.rotation.y = -Math.PI / 2;
  const slab = (w, h, d, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.05, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 10 }); g.translate(0, 0, -(d - 0.05) / 2); return g; };
  const paint = (c, rough = 0.45) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
  sw.add(new THREE.Mesh(slab(2.5, 3.9, 0.18, 0.28), paint(0xdfe3ea))); const well = new THREE.Mesh(slab(1.42, 2.62, 0.05, 0.16), paint(0x1a2030, 0.8)); well.position.z = 0.085; sw.add(well);
  const rocker = new THREE.Group(), cap = new THREE.Mesh(slab(1.26, 2.46, 0.34, 0.12), paint(0xf3f5fa, 0.32)); cap.position.z = 0.06; rocker.add(cap); rocker.position.z = 0.12;
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.2, 0.2) })); led.position.set(0, 0.92, 0.236); rocker.add(led); sw.add(rocker); put(3, sw);
  const l1 = new THREE.PointLight(0x2a62ff, 26, 14, 1.6), l2 = new THREE.PointLight(0xcfe0ff, 34, 16, 1.5), l3 = new THREE.HemisphereLight(0x3a63ff, 0x2a8cff, 0.7); l1.position.copy(at(3, 1.5, 7.6, 0.5)); l2.position.copy(at(3, 1.8, 13.5, 4.6)); rooms[3].things.add(l1, l2, l3);
  const frame = new THREE.Group(), blue = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.6, 3), transparent: true }); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.05), blue), v = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.55), blue); h.position.set(a * 1.225, b * 2.2, 0.4); v.position.set(a * 1.475, b * 1.95, 0.4); frame.add(h, v); }); sw.add(frame);
  const tag = words([{ t: 'Switch: lights', size: 0.3 }], { w: 2.2, h: 0.36, bright: 1.3 }); tag.position.set(-0.4, 2.46, 0.4); sw.add(tag);
  [['Runs on your own PC', 5.97, 7.35, 4.2, [-1, 0], 2.6], ['Always asks first', 0.03, 9.6, 3.2, [1, 0], 5], ['Esc twice stops it', 11, 5.97, 3.1, [0, -1], 7.6]].forEach(([t, x, y, h, n, w]) => { const o = put(3, words([{ t, size: w > 3 ? 1 : 0.52, fit: w > 3, lead: 1 }], { w, h: w > 3 ? w * 0.2 : 2, color: '#7dffb0', bright: 1.5 })); face(o, at(3, x, y, h), n); ticks.push((dt, cam, S) => { o.visible = S.off > 0.01; o.material.uniforms.a.value = smooth(0.35, 1, S.off) * (0.9 + 0.1 * Math.sin(S.time * 2 + x)); }); });
  const toggle = { m: cap, act: 'switch' }; hits.push(toggle); let tilt = 0, vel = 0;
  ticks.push((dt, cam, S) => {
    const goal = S.want ? 0.13 : -0.13; for (let i = 0; i < 4; i++) { vel += ((goal - tilt) * 620 - vel * 24) * (dt / 4); tilt += vel * (dt / 4); } rocker.rotation.x = tilt; rooms[3].dark = S.off; const on = 1 - S.off; l1.intensity = 26 * on; l2.intensity = 34 * on + 0.7 * S.off; l3.intensity = 0.7 * on + 0.035; led.visible = S.off > 0.3;
    const near = smooth(6.2, 4.6, sw.position.distanceTo(cam.position)) * (S.off > 0.5 ? 0.35 : 1), k = 1.35 - 0.35 * near + Math.sin(S.time * 3.2) * 0.012; frame.scale.set(k, k, 1); blue.opacity = near; tag.material.uniforms.show.value = near;
  });

  // Y: same brief, two results
  [['No skill', 6.45, [0.37, -0.93]], ['One skill', 15.6, [-0.37, -0.93]]].forEach(([t, x, n], i) => { const o = put(4, words([{ t, size: 0.62 }], { w: 3, h: 0.72, bright: 1.4 })); const l = Math.hypot(...n); face(o, at(4, x, 25.4, 6.0), n.map((v) => v / l)); o.userData.i = i; });

  // A: two long lines overhead, and a branch for every merged pull request
  const run = new THREE.CatmullRomCurve3([[0.6, 27], [2.6, 29.6], [5.2, 32.6], [9, 33], [14, 33], [17.4, 32], [18.9, 28.4], [19, 22], [19, 14], [19, 8], [19, 3.2]].map(([x, y]) => at(5, x, y, 0)), false, 'centripetal'), L = run.getLength();
  const tube = (curve, r, c, seg) => { const m = put(5, new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 8), new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(...c) }, grow: { value: 0 }, time: glow.time, pulse: { value: -1 } }, vertexShader: 'varying float d; void main(){ d = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 c; uniform float grow, time, pulse; varying float d; void main(){ if (d > grow) discard; float p = exp(-pow((d - pulse) * 14., 2.)) + .8 * smoothstep(grow - .03, grow, d) * step(grow, .995); gl_FragColor = vec4(c * (1. + p * 2.2), 1.); }' }))); return m; };
  const part = (a, b, h) => { const pts = []; for (let i = 0; i <= 40; i++) { const p = run.getPointAt(clamp((a + ((b - a) * i) / 40) / L)); p.y = h; pts.push(p); } return new THREE.CatmullRomCurve3(pts); };
  const pulls = [], TINT = [[1.5, 3.4, 2.2], [3.6, 2.3, 0.7]], RUNS = [[2, 20.5, 6.6, 2.9], [22, L - 0.5, 26.4, 3.1]];
  openSource.forEach((o, r) => {
    const [a, b, first, gap] = RUNS[r], H = 4.7, trunk = tube(part(a, b, H), 0.055, TINT[r], 220); ticks.push((dt, cam, S) => { trunk.material.uniforms.grow.value = clamp((S.along * L + 9 - a) / (b - a)); trunk.material.uniforms.pulse.value = (S.time * 0.16) % 1.3; });
    o.pulls.forEach((p, i) => {
      const s = first + gap * i, side = i % 2 ? 1 : -1, c = run.getPointAt(clamp(s / L)), tan = run.getTangentAt(clamp(s / L)), nrm = new THREE.Vector3(-tan.z, 0, tan.x), pos = c.clone().addScaledVector(nrm, side * 1.42).setY(2.1), back = tan.clone().multiplyScalar(-1).addScaledVector(nrm, -side * 0.34).normalize();
      const m = put(5, words([{ t: `#${p.number}`, size: 0.2, gap: 0.05 }, { t: p.title, size: 0.31, lead: 1.04, gap: 0.09 }, { t: p.summary, size: 0.135, weight: 500, lead: 1.24 }], { w: 2.3, h: 2.15, px: 430, bright: 1.3 })); face(m, pos, [back.x, -back.z]);
      const box = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.15), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); box.position.copy(m.position); box.rotation.copy(m.rotation); put(5, box); hits.push({ m: box, url: pullUrl(o.repo, p.number), text: m });
      const st = pos.clone().setY(3.2), end = run.getPointAt(clamp((s + 2.6) / L)).setY(H), br = tube(new THREE.CatmullRomCurve3([st.clone().setY(3.15), st.clone().setY(3.9).addScaledVector(tan, 0.15), st.clone().setY(H - 0.12).lerp(end, 0.45), end]), 0.032, [2.6, 2.8, 2.9], 40);
      pulls.push({ m, s }); ticks.push((dt, cam, S) => { const d = s - S.along * L; m.material.uniforms.show.value = smooth(6, 4.4, d); m.material.uniforms.a.value = smooth(2.2, 3.3, m.position.distanceTo(cam.position)); br.material.uniforms.grow.value = smooth(7.5, 3.4, d); br.material.uniforms.pulse.value = d < 3.4 ? 1 - clamp((d + 1) / 4) : -1; m.visible = box.visible = d > -1.2 && d < 12; br.visible = d < 9; });
    });
  });
  const auto = put(5, words([{ t: 'AutoGPT', size: 1, fit: true }], { w: 5, h: 1.45, bright: 1.6 })); face(auto, at(5, 5.96, 24.7, 3.2), [-1, 0]);
  const turbo = put(5, words([{ t: 'TurboLLM', size: 1, fit: true }], { w: 6.6, h: 1.6, bright: 1.6 })); face(turbo, at(5, 18.95, 32.98, 3.3), [-0.707, -0.707]); ticks.push((dt, cam, S) => { turbo.material.uniforms.show.value = smooth(12, 16.5, S.along * L); auto.material.uniforms.show.value = smooth(-1, 0.5, cam.position.x - scene.adv * 5 + 2.4); });

  // S: skills hang in the corridor and swing aside as you walk through
  const group = { red: 0, blue: 1, pink: 2, green: 3 }, order = [...skills].sort((a, b) => group[a.color] - group[b.color]);
  order.forEach((k, i) => {
    const row = Math.floor(i / 4), j = i % 4, left = j % 2 ? 1 : -1, w = 2.25, cv = document.createElement('canvas').getContext('2d'); cv.font = `700 100px ${FONT}`; const size = Math.min(0.42, (w / cv.measureText(k.name).width) * 96), ww = Math.min(w, (cv.measureText(k.name).width / 100) * size + 0.05);
    const pivot = new THREE.Group(), m = words([{ t: k.name, size }], { w: ww, h: size * 1.2, px: 420, color: '#ffffff', bright: 1.45 }); pivot.position.copy(at(6, 3 + row * 2.05 + (j > 1 ? 0.7 : 0), 3 + left * 2.75, (j > 1 ? 3.05 : 1.45) + (row % 3) * 0.36)); m.position.x = (left * ww) / 2; pivot.rotation.y = -Math.PI / 2; pivot.add(m); put(6, pivot); let a = 0, v = 0;
    ticks.push((dt, cam, S) => { const d = pivot.position.x - cam.position.x, goal = smooth(2.3, 0.5, d) * 1.45 + Math.sin(S.time * 0.9 + i * 1.7) * 0.05; for (let q = 0; q < 2; q++) { v += ((goal - a) * 70 - v * 9) * (dt / 2); a += v * (dt / 2); } pivot.rotation.y = -Math.PI / 2 + a * left; pivot.visible = d > -1.6; m.material.uniforms.show.value = smooth(7.6, 6, d); });
  });

  // H: whatever is typed, written on the wall
  const wall = put(7, words([{ t: 'Write to me', size: 1 }], { w: 9.4, h: 4.7, px: 218, bright: 1.6 })); face(wall, at(7, 5.96, 8.4, 3.2), [-1, 0]); let last = null;
  const write = (t) => { if (t === last) return; last = t; const c = document.createElement('canvas').getContext('2d'), size = [1.75, 1.5, 1.2, 0.95, 0.75, 0.6, 0.48, 0.4].find((s) => { c.font = `700 ${s * 100}px ${FONT}`; return wrap(c, t, 925).length * s * 0.98 < 4.5 && t.split(/\s/).every((q) => c.measureText(q).width < 930); }) ?? 0.4; wall.userData.draw([{ t, size, lead: 0.98 }], true); };
  ticks.push((dt, cam, S) => rooms.forEach((o) => { o.things.visible = S.rise < 0.75; }));
  return { ticks, hits, write, along: (cam) => { let best = 0, bd = 1e9; const p = new THREE.Vector3(cam.position.x, 0, cam.position.z); for (let i = 0; i <= 120; i++) { const d = run.getPointAt(i / 120).distanceToSquared(p); if (d < bd) { bd = d; best = i / 120; } } return cam.position.x < scene.adv * 5 ? -0.1 : cam.position.x > scene.adv * 6 ? 1.2 : best; } };
}

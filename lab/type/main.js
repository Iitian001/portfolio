import * as THREE from 'three';
import Lenis from 'lenis';
import { openSource, pullUrl } from '../../src/data/openSource.js';
import { skillGroups, skills } from '../../src/data/skills.js';
import { certificates } from '../../src/data/certificates.js';
import { site } from '../../src/data/site.js';
import { buildMerged } from './merged.js';
import './merged.css';

const media = import.meta.glob('./media/*.webp', { eager: true, import: 'default', query: '?url' });
const pic = (name) => media[`./media/${name}.webp`];
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const out = (t) => 1 - (1 - clamp(t)) ** 4;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => innerWidth < 760;

// Content ---------------------------------------------------------------
$('.me').src = pic('me');
$('.before img').src = pic('before-rabbit'); $('.after img').src = pic('after-rabbit');
$('.mail').textContent = site.email; $('.mail').href = `mailto:${site.email}`;
$('.outs').innerHTML = `<a href="${site.github}" target="_blank" rel="noreferrer">GitHub</a><a href="${site.linkedin}" target="_blank" rel="noreferrer">LinkedIn</a>`;
const merged = buildMerged($('.os'), openSource, pullUrl);
$('.about').innerHTML = `<div class="stage"><h2 class="sr">Skills</h2><ul class="drum">${skills.map((k) => `<li>${k.name}</li>`).join('')}</ul><ul class="kinds" aria-hidden="true">${skillGroups.map((g) => `<li data-c="${g.color}">${g.name}</li>`).join('')}</ul></div>`;
$('.certs').innerHTML = `<h2>Certificates</h2><div class="fan">${certificates.map((c, i) => { const t = `<img src="${pic(`cert${i + 1}`)}" alt="${c.title} certificate, ${c.issuer}"><span>${c.title}<small>${c.issuer}</small></span>`; return c.url ? `<a href="${c.url}" target="_blank" rel="noreferrer">${t}</a>` : `<div>${t}</div>`; }).join('')}</div>`;

// Elastic lettering: every letter gets a share of the row, and the font's own
// width axis does the stretching. A small scale covers what the axis cannot.
const probe = document.createElement('span');
probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:900 200px Anybody';
const shed = document.createElement('div'); shed.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:hidden'; shed.append(probe); document.body.append(shed);
const advance = (text, wdth) => { probe.style.fontVariationSettings = `"wdth" ${wdth},"wght" 900`; probe.textContent = text; return probe.getBoundingClientRect().width / 200; };
// The axis is not linear, so interpolate through three measured widths.
const three = (text) => [advance(text, 50), advance(text, 100), advance(text, 150)];
const solve = ([n, m, b], em) => clamp(em < m ? 50 + (50 * (em - n)) / (m - n) : 100 + (50 * (em - m)) / (b - m), 50, 150);
const widthAt = ([n, m, b], wd) => (wd < 100 ? lerp(n, m, (wd - 50) / 50) : lerp(m, b, (wd - 100) / 50));
let CAP = 0.7, TOP = 0.15;
class Row {
  constructor(el) { this.el = el; this.t = [...el.dataset.t]; el.innerHTML = this.t.map((c) => `<i>${c}</i>`).join(''); this.i = [...el.children]; this.grow = this.t.map(() => 1); }
  measure() { this.a = this.t.map(three); }
  /** x, y, w, h in pixels; weight(centre 0..1, index) says how greedy a letter is. */
  set(x, y, w, h, weight, dt) {
    const fs = h / CAP, target = this.t.map((c, k) => (c === ' ' ? 0.35 : 1) * (this.a[k][1] / this.a[0][1]) ** 0.6 * weight(k));
    this.grow = this.grow.map((g, k) => lerp(g, target[k], 1 - Math.exp(-dt * 9)));
    const sum = this.grow.reduce((s, g) => s + g, 0); let at = 0;
    this.el.style.fontSize = `${fs.toFixed(1)}px`; this.el.style.transform = `translate(${x.toFixed(1)}px,${(y - TOP * fs).toFixed(1)}px)`;
    this.mid = [];
    this.i.forEach((el, k) => {
      const lw = (this.grow[k] / sum) * w, em = lw / fs, wd = solve(this.a[k], em), adv = widthAt(this.a[k], wd);
      el.style.fontVariationSettings = `"wdth" ${wd.toFixed(1)},"wght" 900`; el.style.transform = `translateX(${at.toFixed(1)}px) scaleX(${(em / adv).toFixed(4)})`;
      this.mid[k] = x + at + lw / 2; at += lw;
    });
  }
}
const nameRows = $$('.name .row').map((e) => new Row(e)), sayRows = $$('.say .row').map((e) => new Row(e)), joinRows = $$('.join .row').map((e) => new Row(e));
const mouse = { x: innerWidth * 0.2, y: innerHeight * 0.3, sx: 0, sy: 0, seen: false };
addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.seen = true; }, { passive: true });
const greedy = (row, y0, h, phase, time) => (k) => {
  const x = row.mid?.[k] ?? 0, near = Math.exp(-(((x - mouse.x) / (innerWidth * 0.13)) ** 2)) * (mouse.seen && !phone() ? Math.exp(-(((y0 + h / 2 - mouse.y) / (innerHeight * 0.33)) ** 2)) : 0);
  return 1 + near * 1.9 + (reduced ? 0 : 0.42 * Math.max(0, Math.sin(time * 1.15 - k * 0.75 - phase)) ** 3);
};

// WebGL -----------------------------------------------------------------
const webgl = (canvas) => { try { const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); return r; } catch { canvas.hidden = true; return null; } };
const loader = new THREE.TextureLoader();
const load = (name) => { const t = loader.load(pic(name)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// ArtBloom: a real prompt types itself, its cursor becomes a blade, and the
// blade sweeps the finished picture in. The last one turns out to be one of many.
const prompts = [
  ['A stunning aerial drone shot of a crystal clear turquoise cenote in Tulum, Mexico.', 'hero-306', 2 / 3, '#063f37', '#fff'],
  ['A delicate watercolor painting of a peaceful Japanese zen garden in autumn.', 'hero-266', 2 / 3, '#ead9c4', '#0a0a0b'],
  ['A cyberpunk samurai wielding a glowing katana in a neon city, 90s retro anime aesthetic', 'hero-296', 2 / 3, '#35106b', '#fff'],
  ['Hyper-realistic product photograph of a single slim unbranded aluminium soda can', 'hero-29', 1, '#ff9d63', '#0a0a0b'],
];
const LAST = prompts.length - 1, WALL = ['63', '142', 'serum', '88', '222', '234', '86', '254', null, '309', '278', '110', '259', '64', '33', 'bottle', '13', '297', '84', '69', '42', '51', '157', '345', 'detective'];
const art = $('.art'), artStage = art.firstElementChild, promptEl = $('.prompt'), blade = $('.blade'), artEnd = $('.art-end'), artGL = webgl($('canvas', art)), artScene = new THREE.Scene(), flat = new THREE.Camera(), plane = new THREE.PlaneGeometry(1, 1, 1, 24);
const shared = { view: { value: new THREE.Vector2() }, time: { value: 0 }, bend: { value: 0 } };
const quad = (tex, asp) => {
  const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    depthTest: false, uniforms: { ...shared, map: { value: tex }, asp: { value: asp }, rect: { value: new THREE.Vector4() }, edge: { value: 1 }, down: { value: 0 }, zoom: { value: 1 }, dim: { value: 1 } },
    vertexShader: 'uniform vec4 rect; uniform vec2 view; uniform float bend; varying vec2 v; void main(){ v = uv; vec2 p = rect.xy + vec2(uv.x, 1. - uv.y) * rect.zw; float s = p.x / view.x - .5; p.y += (s * s - .08) * bend * view.y; gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.); }',
    // Behind the blade the picture starts as soft colour and settles into focus.
    fragmentShader: `uniform sampler2D map; uniform vec4 rect; uniform float asp, edge, down, zoom, time, dim; varying vec2 v;
      void main(){ float along = mix(v.x, 1. - v.y, down); if (along > edge) discard;
        float soft = 1. - smoothstep(0., .62, edge * 1.62 - along); soft *= soft;
        float ra = rect.z / rect.w; vec2 fit = ra > asp ? vec2(1., asp / ra) : vec2(ra / asp, 1.); vec2 q = (v - .5) * fit * zoom + .5;
        q += soft * .05 * vec2(sin(v.y * 9. + time * 1.3) + sin(v.y * 23. - time), cos(v.x * 8. - time)) * fit;
        vec3 c;
        if (soft < .002) c = texture2D(map, q).rgb;
        else { c = vec3(0.); float w = 0.; for (int i = 0; i < 28; i++) { float f = (float(i) + .5) / 28., a = float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt(f) * soft * .13; float g = 1.15 - f; c += textureLod(map, clamp(q + o * vec2(1., asp), .002, .998), soft * 6.).rgb * g; w += g; } c /= w; }
        gl_FragColor = vec4(c * dim, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.frustumCulled = false; artScene.add(m); return m;
};
const heroes = prompts.map((p) => quad(load(p[1]), p[2]));
const stacked = () => phone() || innerWidth < innerHeight;
const tiles = [], wallTex = new Map(), wallCols = () => (innerWidth / innerHeight < 1.2 ? 3 : 5); let star = null;
const wallTile = (name, col) => { const own = name === null, m = quad(own ? heroes[LAST].material.uniforms.map.value : null, 1), tl = { m, col, asp: 1 }; if (own) star = tl;
  else { if (!wallTex.has(name)) wallTex.set(name, new Promise((ok) => { loader.load(pic(`wall-${name}`), (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; ok(tx); }); })); wallTex.get(name).then((tx) => { tl.asp = tx.image.width / tx.image.height; m.material.uniforms.asp.value = tl.asp; m.material.uniforms.map.value = tx; }); }
  m.renderOrder = own ? 3 : 2; m.visible = false; tiles.push(tl); };
const layWall = () => { tiles.splice(0).forEach((x) => artScene.remove(x.m)); star = null; const nc = wallCols(); WALL.forEach((n, i) => wallTile(n, i % nc)); };
let shown = -1, spots = [], letters = [], typed = -1, frame = [0, 0, 1, 1];
const setPrompt = (k) => {
  if (shown === k) return; shown = k; const W = innerWidth, H = artStage.clientHeight, small = stacked();
  frame = small ? [0, H * 0.44, W, H * 0.56] : [W * 0.45, 0, W * 0.55, H]; promptEl.style.width = small ? '100%' : `${frame[0]}px`; promptEl.style.height = small ? `${frame[1]}px` : '';
  promptEl.innerHTML = `<span>${prompts[k][0].split(' ').map((w) => `<em>${[...w].map((c) => `<i>${c}</i>`).join('')}</em>`).join('<i> </i>')}</span>`; letters = $$('i', promptEl);
  const span = promptEl.firstChild, cs = getComputedStyle(promptEl), bh = promptEl.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), bw = promptEl.clientWidth - 2 * parseFloat(cs.paddingLeft);
  let lo = 14, hi = 220; for (let q = 0; q < 12; q++) { const m = (lo + hi) / 2; promptEl.style.fontSize = `${m}px`; if (span.offsetHeight < bh && span.scrollWidth <= bw + 1 && $$('em', span).every((e) => e.offsetWidth <= bw)) lo = m; else hi = m; } promptEl.style.fontSize = `${lo}px`;
  const o = artStage.getBoundingClientRect(), tx = promptEl.getBoundingClientRect().left - o.left; spots = letters.map((l) => { const r = l.getBoundingClientRect(); return [r.right - o.left - tx, r.top - o.top, r.height]; }); typed = -1;
};
const inkA = new THREE.Color(), inkB = new THREE.Color();
const drawArt = (p, time, vel) => {
  const W = innerWidth, H = artStage.clientHeight, small = stacked(), s = p * (LAST + 2.7), k = Math.min(LAST, Math.floor(s)), f = Math.min(1, s - k), out4 = s - LAST - 1, wallOn = out4 >= 0; setPrompt(k);
  const [fx, fy, fw, fh] = frame, n = Math.round(clamp(f / 0.36) * letters.length); if (n !== typed) { typed = n; letters.forEach((l, i) => l.classList.toggle('on', i < n)); }
  const fly = ramp(0.37, 0.47, f), open = reduced ? (f > 0.4 ? 1 : 0) : ramp(0.46, 0.8, f), gone = ramp(0, 0.34, out4), base = inkA.set(k ? prompts[k - 1][3] : '#0a0a0b').lerp(inkB.set(prompts[k][3]), ramp(0.4, 0.62, f)).getHexString();
  const ink = f > 0.51 || k === 0 ? (f > 0.51 ? prompts[k][4] : '#fff') : prompts[k - 1][4]; promptEl.style.color = ink; blade.style.color = open > 0.02 ? '#fff' : ink; art.dataset.tone = ink;
  artStage.style.background = promptEl.style.background = `#${base}`; promptEl.style.transform = small ? `translateY(${-gone * 101}%)` : `translateX(${-gone * 101}%)`;
  // The cursor blinks at the end of the line, then grows into the blade
  const [cx, cy, ch] = spots[Math.max(0, n - 1)] ?? [0, 0, 60], bw = Math.max(4, ch * 0.075), on = f < 0.36 || fly > 0 || Math.sin(time * 9) > -0.2, thick = Math.max(6, W * 0.007) * (1 - ramp(0.9, 1, open));
  const to = small ? [0, fy + open * fh, W, thick] : [fx + open * fw, 0, thick, H]; blade.style.transform = `translate(${lerp(cx + 4, to[0], fly).toFixed(1)}px,${lerp(cy + ch * 0.12, to[1], fly).toFixed(1)}px) scale(${lerp(on ? bw : 0, to[2], fly).toFixed(1)},${lerp(ch * 0.78, to[3], fly).toFixed(1)})`; blade.style.visibility = wallOn || open > 0.995 ? 'hidden' : 'visible';
  const strip = ramp(0.62, 1, out4); artEnd.style.visibility = strip > 0 ? 'visible' : 'hidden'; artEnd.style.transform = `translateY(${((1 - strip) * 101).toFixed(2)}%)`;
  if (!artGL) return;
  shared.view.value.set(W, H); shared.time.value = time; shared.bend.value = wallOn && !reduced ? lerp(shared.bend.value, clamp(vel / 16000, -0.16, 0.16), 0.15) : 0;
  heroes.forEach((m, i) => { const u = m.material.uniforms; m.visible = !wallOn && (i === k || i === k - 1) && (i < k || open > 0); m.renderOrder = i === k ? 1 : 0; u.rect.value.set(fx, fy, fw, fh); u.edge.value = i < k ? 1 : open; u.down.value = small ? 1 : 0; u.zoom.value = i < k ? 0.94 - open * 0.08 : lerp(0.8, i === LAST ? 1 : 0.94, open); });
  if (wallOn) {
    const nc = wallCols(), gap = small ? 8 : 14, tw = (W - gap * (nc + 1)) / nc, e = reduced ? 1 : ramp(0, 0.8, out4), drift = (out4 * 0.16 + time * 0.006) * H, hs = [];
    tiles.forEach((x) => { x.h = tw / x.asp; x.y = hs[x.col] ?? 0; hs[x.col] = x.y + x.h + gap; });
    const X = (x) => gap + x.col * (tw + gap) + tw / 2;
    // A tile only wraps round once it is fully above the top edge
    const Y = (x) => { const L = hs[x.col], off = tw * 1.55, dir = x.col % 2 ? 1 : -1, mine = x.col === star.col, shift = mine ? H * 0.3 - star.y : x.col * 137; return (((x.y + shift + dir * drift * (mine ? e : 1) + off) % L) + L) % L - off + x.h / 2; };
    const z = Math.max(fw / tw, fh / star.h) ** (1 - e), hx = X(star), hy = Y(star), ax = lerp(fx + fw / 2, hx, e), ay = lerp(fy + fh / 2, hy, e);
    tiles.forEach((x) => { const w = tw * z, h = x.h * z, u = x.m.material.uniforms; u.rect.value.set(ax + (X(x) - hx) * z - w / 2, ay + (Y(x) - hy) * z - h / 2, w, h); x.m.visible = true; });
  } else tiles.forEach((x) => { x.m.visible = false; });
  artGL.render(artScene, flat);
};

// ui.artbloom: real templates on the inside of a cylinder -----------------
const temps = [['sprig', 'Sprig', '#a8d94c'], ['assembly', 'Assembly', '#2233ff'], ['the-descent', 'The Descent', '#35b6d0'], ['developer-room', 'Developer Room', '#5b2a8c'], ['folio', 'Folio', '#d9b999'], ['umbra', 'Umbra', '#15131c'], ['solstice', 'Solstice', '#b5532a'], ['monolith-atelier', 'Monolith Atelier', '#d5c5b0'], ['sillage', 'Sillage', '#12303a'], ['momentum', 'Momentum', '#6d5dff']];
const LIGHT = ['sprig', 'the-descent', 'folio', 'monolith-atelier'];
const ui = $('.ui'), uiStage = $('.stage', ui), uiName = $('.ui-name'), uiGL = webgl($('canvas', ui)), uiScene = new THREE.Scene(), uiCam = new THREE.PerspectiveCamera(46, 1, 0.1, 60), ringG = new THREE.Group(), STEP = 0.66, R = 9;
uiScene.add(ringG); const speed = { value: 0 };
temps.forEach(([id], i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 40, 20), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: load(`t-${id}`) }, a0: { value: -i * STEP }, turn: { value: 0 }, speed, wide: { value: 0.6 } },
    vertexShader: `uniform float a0, turn, speed, wide; varying vec2 v; varying float d; void main(){ v = uv; float a = a0 + turn + (.5 - uv.x) * wide; float h = wide * ${R}. * .625; vec3 p = vec3(-sin(a) * ${R}., (uv.y - .5) * h, -cos(a) * ${R}.); d = a; p.y += sin(a * 2.2) * speed * 1.1 + abs(speed) * 1.1 + abs(a) * abs(a) * .25 * (uv.y - .5); p.z += abs(speed) * 1.4 * cos(a); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform sampler2D map; uniform float speed; varying vec2 v; varying float d; void main(){ float s = speed * .006; vec3 c = vec3(texture2D(map, v + vec2(s, 0.)).r, texture2D(map, v).g, texture2D(map, v - vec2(s, 0.)).b); gl_FragColor = vec4(c * (1. - min(max(abs(d) - .25, 0.) * .3, .3)), 1.);\n#include <colorspace_fragment>\n}' }));
  m.frustumCulled = false; ringG.add(m);
});
let front = -1, nameAt = 1, uiPos = 0; const colA = new THREE.Color(), colB = new THREE.Color();
const drawUi = (p, dt, vel) => {
  const target = ramp(0, 1, p) * 0.25 * (temps.length - 1) + p * 0.75 * (temps.length - 1); uiPos = reduced ? Math.round(target) : target; speed.value = reduced ? 0 : lerp(speed.value, clamp(vel / 3800, -1, 1), 1 - Math.exp(-dt * 7));
  const near = clamp(Math.round(uiPos), 0, temps.length - 1), i = Math.min(temps.length - 2, Math.floor(uiPos));
  colA.set(temps[i][2]).lerp(colB.set(temps[i + 1][2]), ramp(0.3, 0.7, uiPos - i)); uiStage.style.background = `#${colA.getHexString()}`; const light = LIGHT.includes(temps[near][0]); uiStage.style.color = light ? '#0a0a0b' : '#fff';
  if (near !== front) { front = near; nameAt = 0; const [id, name] = temps[near]; uiName.href = `https://ui.artbloom.tech/artbloom/templates/${id}`; uiName.firstChild.textContent = name; uiName.dataset.a = three(name).join(); }
  nameAt = Math.min(1, nameAt + dt * 1.6);
  const axis = uiName.dataset.a.split(',').map(Number), fs = uiName.clientHeight || 1, room = (innerWidth * 0.94) / fs, wd = solve(axis, room), adv = widthAt(axis, wd), fit = Math.min(1, room / adv), e = reduced ? 1 : out(nameAt);
  uiName.firstChild.style.fontVariationSettings = `"wdth" ${lerp(50, wd, e).toFixed(1)},"wght" 900`; uiName.firstChild.style.transform = `translateX(-50%) scale(${fit.toFixed(3)},${(e * (0.7 + 0.3 * fit)).toFixed(3)})`;
  if (!uiGL) return; ringG.children.forEach((m) => { m.material.uniforms.turn.value = uiPos * STEP; m.visible = Math.abs(m.material.uniforms.a0.value + uiPos * STEP) < 1.5; }); uiCam.position.y = phone() ? -0.95 : -1; uiGL.render(uiScene, uiCam);
};
ui.addEventListener('click', (e) => { if (!e.target.closest('a') && uiName.href) { const y = (e.clientY / innerHeight - 0.45) ** 2; if (y < 0.08 && Math.abs(e.clientX / innerWidth - 0.5) < 0.32) uiName.click(); } });

// Local Dive: it points, asks, and waits for the click ---------------------
const dive = $('.dive'), hand = $('.hand'), mark = $('.mark'), may = $('.may'), toggle = (v) => { dive.classList.toggle('off', v); $('.switch').setAttribute('aria-checked', String(v)); };
$('.allow').addEventListener('click', () => toggle(true)); $('.switch').addEventListener('click', () => toggle(!dive.classList.contains('off')));
const drawDive = (p, time) => {
  const W = innerWidth, H = innerHeight, go = ramp(0.08, 0.5, p), off = dive.classList.contains('off'), cx = W * 0.5 + Math.min(W * 0.19, H * 0.3), cy = H * 0.68;
  $('.ask').style.clipPath = `inset(0 0 0 ${(1 - ramp(-0.12, 0.08, p)) * 100}%)`; const press = p > 0.5 ? Math.sin(time * 3) * 0.03 : 0;
  hand.style.transform = `translate(${lerp(W * 1.05, cx, go) + Math.sin(go * Math.PI) * -W * 0.12}px,${lerp(H * 0.25, cy, go) - Math.sin(go * Math.PI) * H * 0.2}px) rotate(${(1 - go) * -28}deg) scale(${1 + press})`; hand.style.opacity = off ? 0 : 1;
  const m = ramp(0.46, 0.58, p); mark.style.opacity = m; mark.style.transform = `scale(${1.35 - m * 0.35 + Math.sin(time * 4) * 0.012})`;
  const a = ramp(0.56, 0.68, p); may.style.opacity = a; may.style.visibility = a > 0.02 && !off ? 'visible' : 'hidden'; may.style.transform = `scale(${0.6 + a * 0.4})`;
};

// Design Craft: the same sentence before and after -------------------------
const craft = $('.craft'), after = $('.after'), edge = $('.edge'); let held = null;
craft.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && e.clientY < innerHeight * 0.9 && !e.target.closest('.craft-text')) held = e.clientX / innerWidth; }); craft.addEventListener('pointerleave', () => { held = null; });
let cut = 0; const drawCraft = (p, dt) => { const auto = ramp(0.12, 0.72, p); cut = lerp(cut, held !== null && auto > 0.03 ? held : auto, 1 - Math.exp(-dt * 8)); after.style.clipPath = `inset(0 ${(100 - cut * 100).toFixed(2)}% 0 0)`; edge.style.transform = `translateX(${(cut * innerWidth).toFixed(1)}px)`; };

// Merged: two halves of the word slam together, then the changes play one by one
const os = $('.os');
const drawOs = (p, t, dt) => {
  const now = merged.draw(p * (merged.count - 0.001), t, reduced), W = innerWidth, H = innerHeight, pad = Math.max(10, W * 0.014); os.dataset.tone = now.tone;
  if (now.k === 0) { const enter = 1 - clamp(os.getBoundingClientRect().top / H), hit = reduced ? 1 : (enter * 0.62 + clamp(now.f / 0.3) * 0.38) ** 2, after = reduced ? 9 : (now.f - 0.3) * 9, h = Math.min(H * 0.6, W * (phone() ? 0.62 : 0.42)), half = (W - pad * 2) / 2, y = phone() ? H * 0.16 : H * 0.1, squash = after > 0 ? Math.exp(-after * 1.4) * Math.cos(after * 5) : 0;
    joinRows.forEach((r, i) => { const w = half - 3; r.set(i ? W - pad - w + (1 - hit) * W * 0.5 : pad - (1 - hit) * W * 0.5, y, w, h, (k) => 1 + (i ? 2 - k : k) * -0.32 * squash + 0.25 * Math.max(0, Math.sin(t * 1.2 - k - i * 3)) ** 3, dt); }); $('.intro p').style.opacity = ramp(0.24, 0.4, reduced ? 1 : now.f + 0.001); }
};
merged.buttons.forEach((b, i) => b.addEventListener('click', () => { const [top, len] = span(os), y = top + ((i + 1.7) / merged.count) * len; if (lenis) lenis.scrollTo(y, { duration: 1.1 }); else scrollTo(0, y); }));

// Skills on a drum: one size, one turn, the middle one lit
const about = $('.about'), drum = $$('.drum li'), kinds = $$('.kinds li');
const drawDrum = (p) => { const n = drum.length, pos = p * (n - 1), near = Math.round(pos), stepA = 360 / n, R = 3.6; drum.forEach((e, i) => { const a = ((((i - (reduced ? near : pos)) * stepA) % 360) + 540) % 360 - 180, v = Math.abs(a) < 88; e.style.visibility = v ? 'visible' : 'hidden'; if (!v) return; e.style.transform = `translateZ(${-R}em) rotateX(${(-a).toFixed(2)}deg) translateZ(${R}em)`; e.style.opacity = Math.max(0.06, Math.cos((a * Math.PI) / 180) ** 2.4 * (i === near ? 1 : 0.5)).toFixed(3); e.style.color = i === near ? '#ff3b14' : '#f3f2ef'; }); kinds.forEach((k) => k.classList.toggle('on', k.dataset.c === skills[near].color)); };

// Certificates open as you reach them, or under the pointer
const fan = $('.fan'), cards = [...fan.children]; let picked = -1; const pick = (i) => { if (i !== picked) { picked = i; cards.forEach((c, k) => c.classList.toggle('on', k === i)); } };
cards.forEach((c, i) => { c.addEventListener('pointerenter', () => { fan.dataset.held = 1; pick(i); }); c.addEventListener('focus', () => pick(i)); }); fan.addEventListener('pointerleave', () => delete fan.dataset.held);
const drawFan = () => { const r = fan.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || fan.dataset.held) return; pick(clamp(Math.floor(((innerHeight * 0.75 - r.top) / (innerHeight * 0.95)) * cards.length), 0, cards.length - 1)); };

// Frame loop --------------------------------------------------------------
const lenis = reduced ? null : new Lenis({ lerp: 0.11, anchors: true });
const me = $('.me'), pass = $('.pass'), hero = $('.hero'), caps = $$('.cap'), contact = $('.contact');
const head = $('header'), HEAD = [[hero, () => '#0a0a0b'], [art, () => art.dataset.tone ?? '#fff'], [ui, () => uiStage.style.color], [dive, () => (dive.classList.contains('off') ? '#fff' : '#0a0a0b')], [craft, () => '#0a0a0b'], [os, () => os.dataset.tone ?? '#fff'], [about, () => '#fff'], [$('.certs'), () => '#0a0a0b'], [contact, () => '#0a0a0b']];
// Pinned scenes run while they are pinned; their last screen is spent being covered by the next one.
const pinned = [hero, art, ui, dive, craft, os, about], covered = new Set(pinned);
const progress = (el) => { const r = el.getBoundingClientRect(); return [-r.top / Math.max(1, r.height - innerHeight * (covered.has(el) ? 2 : 1)), r.top < innerHeight && r.bottom > 0]; };
const span = (el) => { const r = el.getBoundingClientRect(); return [r.top + scrollY, Math.max(0, r.height - innerHeight * (covered.has(el) ? 2 : 1))]; };
const cover = () => pinned.forEach((el) => { const r = el.getBoundingClientRect(), c = clamp((innerHeight * 2 - r.bottom) / innerHeight), st = el.firstElementChild; if (c === (st.c ?? 0)) return; st.c = c; st.style.transform = c && c < 1 && !reduced ? `translateY(${(-c * 16).toFixed(2)}%)` : ''; st.style.setProperty('--dim', (c * 0.55).toFixed(3)); });
const state = { time: 0, start: 0, y: scrollY, vel: 0 };
const step = (dt) => {
  state.time += dt; const t = state.time, W = innerWidth, H = hero.firstElementChild.clientHeight, small = phone(), pad = Math.max(10, W * 0.014);
  state.vel = lerp(state.vel, (scrollY - state.y) / Math.max(dt, 0.001), 0.25); state.y = scrollY; mouse.sx = lerp(mouse.sx, mouse.x / W - 0.5, 1 - Math.exp(-dt * 5)); mouse.sy = lerp(mouse.sy, mouse.y / H - 0.5, 1 - Math.exp(-dt * 5));
  const [hp, hv] = progress(hero);
  if (hv) {
    const q = clamp(hp), intro = reduced ? 1 : out(t / 1.5), open = ramp(0.03, 0.42, q), gap2 = small ? 0 : Math.min(W * 0.36, H * 0.565), gap1 = small ? 0 : H * 0.3, h1 = small ? H * 0.16 : H * 0.38, h2 = small ? H * 0.16 : H * 0.42, y1 = small ? 64 : 62, y2 = small ? y1 + h1 + 10 : H - h2 - (small ? 0 : 76);
    [[0, 0, gap1, y1, h1], [1, 1, gap1, y1, h1], [2, 0, gap2, y2, h2], [3, 1, gap2, y2, h2]].forEach(([i, right, gap, y, h]) => {
      const full = (W - gap) / 2 - pad - (gap ? 6 : 2), w = Math.max(2, full * (1 - open)), rise = reduced ? 1 : out((t - 0.12 * i) / 1.3), hh = Math.max(2, h * rise);
      nameRows[i].set(right ? W - pad - w : pad, i < 2 ? y : y + h - hh, w, hh, greedy(nameRows[i], y, h, i * 0.9, t), dt); nameRows[i].el.style.visibility = open > 0.985 ? 'hidden' : 'visible';
    });
    me.style.transform = `translate(${(-mouse.sx * 16).toFixed(1)}px,${((1 - intro) * H + q * H * 0.05).toFixed(1)}px) scale(${1 + ramp(0, 1, q) * 0.22})`;
    pass.style.transform = `translate(${lerp(W * 1.02, -pass.offsetWidth + W * 0.1, clamp((q - 0.2) / 0.8)).toFixed(1)}px,-50%)`; caps.forEach((c) => { c.style.opacity = (1 - ramp(0.02, 0.16, q)) * ramp(0.8, 1.6, reduced ? 9 : t); });
  }
  let [p, v] = progress(art); if (v) drawArt(clamp(p), t, state.vel); [p, v] = progress(ui); if (v) drawUi(clamp(p), dt, state.vel); [p, v] = progress(dive); if (v) drawDive(p, t); [p, v] = progress(craft); if (v) drawCraft(clamp(p), dt);
  [p, v] = progress(os); if (v) drawOs(clamp(p), t, dt); [p, v] = progress(about); if (v) drawDrum(clamp(p)); drawFan(); cover();
  const tone = HEAD.findLast(([el]) => { const r = el.getBoundingClientRect(); return r.top <= 34 && r.bottom > 34; }); head.style.color = tone ? tone[1]() : '#0a0a0b'; head.style.background = tone?.[0] === ui ? uiStage.style.background : tone?.[0] === art ? artStage.style.background : ''; if (Math.abs(state.vel) > 60) head.classList.toggle('away', state.vel > 0 && scrollY > H * 0.4);
  const c = contact.getBoundingClientRect(); if (c.top < H) { const come = reduced ? 1 : ramp(H, 0, c.top), h = Math.min((c.height - (small ? 270 : 300)) / 2, W * (small ? 0.62 : 0.4)); sayRows.forEach((r, i) => { const y = 70 + i * (h + 12); r.set(pad, y, W - pad * 2, Math.max(2, h * (0.15 + 0.85 * come)), greedy(r, y + c.top, h, i, t), dt); }); }
};
const measure = () => {
  const g = document.createElement('canvas').getContext('2d'); g.font = '900 200px Anybody'; CAP = g.measureText('H').actualBoundingBoxAscent / 200; const f = g.measureText('H'); TOP = 0.5 - (f.fontBoundingBoxAscent + f.fontBoundingBoxDescent) / 400 + f.fontBoundingBoxAscent / 200 - CAP;
  [...nameRows, ...sayRows, ...joinRows].forEach((r) => r.measure()); merged.measure(); layWall();
  drum.forEach((e) => { const fs = parseFloat(getComputedStyle(e).fontSize), axis = three(e.textContent), wd = Math.min(78, solve(axis, (about.firstElementChild.clientWidth - 2 * drum[0].parentElement.offsetLeft) / fs - 0.05)); e.style.fontVariationSettings = `"wdth" ${wd.toFixed(1)},"wght" 900`; }); shown = -1; front = -1;
  for (const [r, el] of [[artGL, art], [uiGL, ui]]) r?.setSize(innerWidth, el.firstElementChild.clientHeight, false); uiCam.aspect = innerWidth / innerHeight; uiCam.fov = phone() ? 78 : Math.max(36, 72 - uiCam.aspect * 18); uiCam.updateProjectionMatrix();
};
let last = 0, manual = false, wide = 0;
const loop = (now) => { if (manual) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; lenis?.raf(now); if (!document.hidden) step(dt); };
addEventListener('resize', () => { if (innerWidth !== wide || !phone()) { wide = innerWidth; measure(); } });
Promise.race([Promise.all([document.fonts.load('900 100px Anybody'), me.decode().catch(() => {})]), new Promise((r) => setTimeout(r, 4000))]).then(() => { wide = innerWidth; measure(); window.world = { state, step, span: (q) => span($(q)), hold: () => { manual = true; lenis?.destroy(); }, measure }; requestAnimationFrame(loop); });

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

// ArtBloom: the text cursor of a prompt opens into the image it made.
const prompts = [
  ['Create a stylish retro-futuristic detective standing beneath a glowing street sign in a rainy 1980s-inspired city', 'ab-detective', 1182 / 1330],
  ['Create a realistic commercial advertisement of an ice-cold glass bottle emerging from crushed ice', 'ab-bottle', 1024 / 1536],
  ['Create an elegant black perfume bottle placed on a glossy obsidian platform', 'ab-perfume', 1122 / 1402],
];
prompts[2][0] = 'Create a premium advertising photograph of an elegant black perfume bottle placed on a glossy obsidian platform';
const art = $('.art'), promptEl = $('.prompt'), wall = $('.wall'), artEnd = $('.art-end'), artGL = webgl($('canvas', art));
const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, 40), new THREE.ShaderMaterial({
  transparent: true, depthTest: false, uniforms: { rect: { value: new THREE.Vector4() }, view: { value: new THREE.Vector2() }, map: { value: null }, amount: { value: 0 }, time: { value: 0 }, bend: { value: 0 } },
  vertexShader: 'uniform vec4 rect; uniform vec2 view; uniform float bend; varying vec2 v; void main(){ v = uv; vec2 p = rect.xy + vec2(uv.x, 1. - uv.y) * rect.zw; p.x += sin(uv.y * 3.14159) * bend * view.x; gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.); }',
  fragmentShader: `uniform sampler2D map; uniform float amount, time; uniform vec4 rect; varying vec2 v;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    vec3 hue(vec2 p){ return vec3(h(p), h(p + 7.7), h(p + 19.3)); }
    void main(){ float block = mix(64., 1., pow(amount, .45)); vec2 px = rect.zw; vec2 cell = floor(v * px / block);
      float a = clamp(amount * 1.5 - h(floor(v * px / max(block, 14.))) * .5, 0., 1.);
      vec2 q = amount > .985 ? v : (cell + .5) * block / px; vec3 c = texture2D(map, clamp(q, 0., 1.)).rgb;
      vec3 n = texture2D(map, hue(cell + floor(time * 11.)).xy).rgb; c = mix(n, c, smoothstep(.1, .75, a)); c += (h(floor(v * px / 2.) + floor(time * 20.)) - .5) * .3 * (1. - amount);
      c = mix(vec3(1.), c, smoothstep(0., .06, amount)); gl_FragColor = vec4(c, 1.); if (amount > .985) gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`,
}));
quad.frustumCulled = false; const artScene = new THREE.Scene(), flat = new THREE.Camera(); artScene.add(quad);
const artTex = prompts.map((p) => load(p[1]));
const COLS = [['ab-ring', 'ab-serum', 'ab-one'], ['ab-detective', 'ab-headphones', 'ab-planet'], ['ab-nebula', 'ab-bottle', 'ab-library'], ['ab-volt', 'ab-perfume', 'ab-ring'], ['ab-planet', 'ab-library', 'ab-headphones']];
wall.innerHTML = COLS.slice(0, phone() ? 3 : 5).map((c) => `<div>${[...c, ...c].map((n) => `<img src="${pic(n)}" alt="">`).join('')}</div>`).join('');
let shown = -1, spots = [], letters = [];
const setPrompt = (k) => {
  if (shown === k) return; shown = k; promptEl.innerHTML = `<span>${[...prompts[k][0]].map((c) => `<i>${c}</i>`).join('')}</span>`; letters = $$('i', promptEl);
  let lo = 16, hi = 400; const box = promptEl.clientHeight - 100, span = promptEl.firstChild; for (let q = 0; q < 12; q++) { const m = (lo + hi) / 2; promptEl.style.fontSize = `${m}px`; if (span.offsetHeight < box * (phone() ? 0.72 : 0.94) && span.scrollWidth <= promptEl.clientWidth) lo = m; else hi = m; } promptEl.style.fontSize = `${lo}px`;
  const o = promptEl.getBoundingClientRect(); spots = letters.map((l) => { const r = l.getBoundingClientRect(); return [r.right - o.left, r.top - o.top, r.height]; }); typed = -1;
};
let typed = -1;
const drawArt = (p, time, vel) => {
  const W = innerWidth, H = art.firstElementChild.clientHeight, s = p * 4.4, k = Math.min(2, Math.floor(s)), f = s - k, inWall = s > 2.96;
  const wallIn = ramp(2.86, 3.35, s); wall.style.visibility = artEnd.style.visibility = wallIn > 0 ? 'visible' : 'hidden'; wall.style.opacity = wallIn; artEnd.style.opacity = ramp(3.2, 3.7, s); artEnd.style.transform = `translateY(${(1 - ramp(3.2, 3.8, s)) * 90}px)`;
  if (wallIn > 0) [...wall.children].forEach((c, i) => { const go = ((s - 2.86) * (i % 2 ? 9 : 20) + time * (i % 2 ? 0.5 : 0.9)) * H * 0.01 + i * 40; c.style.transform = `translateY(${i % 2 ? go - H * 0.5 : -go}px)`; });
  promptEl.style.display = inWall ? 'none' : ''; if (!inWall) setPrompt(k);
  const n = Math.round(clamp(f / 0.36) * letters.length); if (!inWall && n !== typed) { typed = n; letters.forEach((l, i) => l.classList.toggle('on', i < n)); }
  const open = ramp(0.38, 0.66, f), leave = k < 2 ? ramp(0.88, 1, f) : 0; promptEl.style.opacity = 1 - open * 0.45 - leave * 0.55;
  if (!artGL) return;
  const [cx, cy, ch] = spots[Math.max(0, n - 1)] ?? [0, 0, 60], asp = prompts[k][2], th = Math.min(H * 0.9, (W * 0.88) / asp), tw = th * asp, blink = open > 0 || Math.sin(time * 9) > -0.2 || f < 0.36;
  const u = quad.material.uniforms, wallOut = ramp(2.9, 3.25, s), cw = Math.max(5, ch * 0.09);
  u.rect.value.set(lerp(cx + 4, (W - tw) / 2, open), lerp(cy + ch * 0.1, (H - th) / 2, open) - (leave + wallOut) * H * 1.05, lerp(blink ? cw : 0, tw, open ** 1.4), lerp(ch * 0.8, th, open));
  u.view.value.set(W, H); u.map.value = artTex[k]; u.amount.value = reduced ? (open > 0.5 ? 1 : 0) : ramp(0.4, 0.8, f); u.time.value = time; u.bend.value = clamp(vel * 0.00004, -0.05, 0.05) * open; quad.visible = s < 3.3; artGL.render(artScene, flat);
};

// ui.artbloom: real templates on the inside of a cylinder -----------------
const temps = [['sprig', 'Sprig', '#a8d94c'], ['assembly', 'Assembly', '#2233ff'], ['the-descent', 'The Descent', '#35b6d0'], ['developer-room', 'Developer Room', '#5b2a8c'], ['folio', 'Folio', '#d9b999'], ['umbra', 'Umbra', '#15131c'], ['solstice', 'Solstice', '#b5532a'], ['monolith-atelier', 'Monolith Atelier', '#d5c5b0'], ['sillage', 'Sillage', '#12303a'], ['momentum', 'Momentum', '#6d5dff']];
const LIGHT = ['sprig', 'the-descent', 'folio', 'monolith-atelier'];
const ui = $('.ui'), uiStage = $('.stage', ui), uiName = $('.ui-name'), uiGL = webgl($('canvas', ui)), uiScene = new THREE.Scene(), uiCam = new THREE.PerspectiveCamera(46, 1, 0.1, 60), ringG = new THREE.Group(), STEP = 0.66, R = 9;
uiScene.add(ringG); const speed = { value: 0 };
temps.forEach(([id], i) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 40, 20), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { map: { value: load(`t-${id}`) }, a0: { value: -i * STEP }, turn: { value: 0 }, speed, wide: { value: 0.6 } },
    vertexShader: `uniform float a0, turn, speed, wide; varying vec2 v; varying float d; void main(){ v = uv; float a = a0 + turn + (.5 - uv.x) * wide; float h = wide * ${R}. * .625; vec3 p = vec3(-sin(a) * ${R}., (uv.y - .5) * h, -cos(a) * ${R}.); d = a; p.y += sin(a * 2.2) * speed * 1.1 + abs(speed) * 1.1 + abs(a) * abs(a) * .25 * (uv.y - .5); p.z += abs(speed) * 1.4 * cos(a); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'uniform sampler2D map; uniform float speed; varying vec2 v; varying float d; void main(){ float s = speed * .035; vec3 c = vec3(texture2D(map, v + vec2(s, 0.)).r, texture2D(map, v).g, texture2D(map, v - vec2(s, 0.)).b); gl_FragColor = vec4(c * (1. - min(abs(d) * .42, .55)), 1.);\n#include <colorspace_fragment>\n}' }));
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
const head = $('header'), HEAD = [[hero, () => '#0a0a0b'], [art, () => '#fff'], [ui, () => uiStage.style.color], [dive, () => (dive.classList.contains('off') ? '#fff' : '#0a0a0b')], [craft, () => '#0a0a0b'], [os, () => os.dataset.tone ?? '#fff'], [about, () => '#fff'], [$('.certs'), () => '#0a0a0b'], [contact, () => '#0a0a0b']];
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
  const tone = HEAD.findLast(([el]) => { const r = el.getBoundingClientRect(); return r.top <= 34 && r.bottom > 34; }); head.style.color = tone ? tone[1]() : '#0a0a0b'; head.style.background = tone?.[0] === ui ? uiStage.style.background : ''; if (Math.abs(state.vel) > 60) head.classList.toggle('away', state.vel > 0 && scrollY > H * 0.4);
  const c = contact.getBoundingClientRect(); if (c.top < H) { const come = reduced ? 1 : ramp(H, 0, c.top), h = Math.min((c.height - (small ? 270 : 300)) / 2, W * (small ? 0.62 : 0.4)); sayRows.forEach((r, i) => { const y = 70 + i * (h + 12); r.set(pad, y, W - pad * 2, Math.max(2, h * (0.15 + 0.85 * come)), greedy(r, y + c.top, h, i, t), dt); }); }
};
const measure = () => {
  const g = document.createElement('canvas').getContext('2d'); g.font = '900 200px Anybody'; CAP = g.measureText('H').actualBoundingBoxAscent / 200; const f = g.measureText('H'); TOP = 0.5 - (f.fontBoundingBoxAscent + f.fontBoundingBoxDescent) / 400 + f.fontBoundingBoxAscent / 200 - CAP;
  [...nameRows, ...sayRows, ...joinRows].forEach((r) => r.measure()); merged.measure();
  drum.forEach((e) => { const fs = parseFloat(getComputedStyle(e).fontSize), axis = three(e.textContent), wd = Math.min(78, solve(axis, (about.firstElementChild.clientWidth - 2 * drum[0].parentElement.offsetLeft) / fs - 0.05)); e.style.fontVariationSettings = `"wdth" ${wd.toFixed(1)},"wght" 900`; }); shown = -1; front = -1;
  for (const [r, el] of [[artGL, art], [uiGL, ui]]) r?.setSize(innerWidth, el.firstElementChild.clientHeight, false); uiCam.aspect = innerWidth / innerHeight; uiCam.fov = phone() ? 78 : Math.max(36, 72 - uiCam.aspect * 18); uiCam.updateProjectionMatrix();
};
let last = 0, manual = false, wide = 0;
const loop = (now) => { if (manual) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; lenis?.raf(now); if (!document.hidden) step(dt); };
addEventListener('resize', () => { if (innerWidth !== wide || !phone()) { wide = innerWidth; measure(); } });
Promise.race([Promise.all([document.fonts.load('900 100px Anybody'), me.decode().catch(() => {})]), new Promise((r) => setTimeout(r, 4000))]).then(() => { wide = innerWidth; measure(); window.world = { state, step, span: (q) => span($(q)), hold: () => { manual = true; lenis?.destroy(); }, measure }; requestAnimationFrame(loop); });

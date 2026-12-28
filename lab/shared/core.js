// Shared by the three worlds: page text from the real data, scroll position as a
// chapter number, pointer, sound and the frame loop.
import * as THREE from 'three';
import { projects } from '../../src/data/projects.js';
import { openSource, pullUrl } from '../../src/data/openSource.js';
import { site } from '../../src/data/site.js';

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = () => innerWidth < 760;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export { projects, openSource, site };

const out = (href, text) => `<a class="btn" href="${href}" target="_blank" rel="noreferrer">${text}</a>`;

/** Chapters: start, four projects, merged, contact. `say` lets a world name them. */
export const chapterIds = ['start', ...projects.map((p) => p.id), 'merged', 'contact'];

export function buildPage(say = {}) {
  const pulls = openSource.map(({ name, pulls: list, repo }) => `
    <div class="repo"><h3>${name} <span>${list.length} merged</span></h3>
      <ul>${list.map((p) => `<li><a href="${pullUrl(repo, p.number)}" target="_blank" rel="noreferrer">${p.title}</a></li>`).join('')}</ul>
    </div>`).join('');
  const copy = {
    start: `<h1>${site.fullName}</h1><p class="lead">${site.role}. ${say.start ?? ''}</p><p class="hint">${say.hint ?? 'Scroll to begin'}</p>`,
    merged: `<h2>${say.merged ?? 'Merged'}</h2><p>${say.mergedText ?? ''}</p><div class="repos">${pulls}</div>`,
    contact: `<h2>${say.contact ?? 'Write to me'}</h2><p class="lead">Available for freelance work and new opportunities.</p>
      <p class="mail"><a href="mailto:${site.email}">${site.email}</a></p>
      <p class="row">${out(site.github, 'GitHub')}${out(site.linkedin, 'LinkedIn')}</p>`,
  };
  for (const p of projects) {
    copy[p.id] = `<h2>${p.title}</h2><p class="kind">${p.kind}</p><p>${p.desc}</p><p class="row">${
      p.link ? out(p.link, 'Visit the live site') : `<span class="status">${p.status}</span>`}${p.source ? out(p.source, 'Read the code') : ''}</p>`;
  }
  const main = document.querySelector('main');
  main.innerHTML = chapterIds.map((id) => `<section id="${id}" class="chapter chapter-${id}"><div class="stage"><div class="copy">${copy[id]}</div></div></section>`).join('');
  return [...main.querySelectorAll('section')];
}

/** Chapter navigation: one labelled dot per chapter. */
export function buildNav(names) {
  const nav = document.querySelector('nav');
  nav.innerHTML = chapterIds.map((id, i) => `<a href="#${id}" aria-label="${names[i]}"><i></i><span>${names[i]}</span></a>`).join('');
  return [...nav.children];
}

export function run({ update, resize, sections, navLinks, renderer }) {
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, down: false, moved: -10, speed: 0 };
  const state = { time: 0, dt: 0, pos: 0, target: 0, velocity: 0, pointer };
  const copies = sections.map((s) => s.querySelector('.copy'));
  let boxes = [], quality = 1, slow = 0;
  const listeners = [];

  const measure = () => {
    const y = scrollY;
    boxes = sections.map((s) => { const r = s.getBoundingClientRect(); return [r.top + y, r.height]; });
    renderer.setPixelRatio(Math.min(devicePixelRatio, phone() ? 1.6 : 1.75) * quality);
    renderer.setSize(innerWidth, innerHeight, false);
    resize?.(innerWidth, innerHeight);
  };

  // Chapter number plus how far through it: 2.5 is halfway through the third.
  // The last chapter is one screen tall, so the scroll range ends on its start.
  const readScroll = () => {
    for (let i = boxes.length - 1; i >= 0; i--) if (scrollY >= boxes[i][0] - 1) return Math.min(i + (scrollY - boxes[i][0]) / boxes[i][1], boxes.length - 1);
    return 0;
  };

  addEventListener('resize', measure);
  addEventListener('pointermove', (e) => {
    const x = (e.clientX / innerWidth) * 2 - 1, y = 1 - (e.clientY / innerHeight) * 2;
    pointer.speed = Math.min(1, pointer.speed + Math.hypot(x - pointer.x, y - pointer.y) * 1.5);
    pointer.x = x; pointer.y = y; pointer.moved = state.time;
  }, { passive: true });
  addEventListener('pointerdown', (e) => {
    if (e.target.closest('a,button')) return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = 1 - (e.clientY / innerHeight) * 2;
    pointer.down = true; pointer.moved = state.time; listeners.forEach((f) => f(state));
  });
  for (const type of ['pointerup', 'pointercancel', 'blur']) addEventListener(type, () => { pointer.down = false; });

  const step = (dt) => {
    state.dt = dt; state.time += dt;
    state.target = readScroll();
    const before = state.pos;
    state.pos = reduced ? state.target : lerp(state.pos, state.target, 1 - Math.exp(-dt * 5));
    if (Math.abs(state.pos - state.target) < 1e-4) state.pos = state.target;
    state.velocity = lerp(state.velocity, (state.pos - before) / Math.max(dt, 1e-3), 0.2);
    pointer.sx = lerp(pointer.sx, pointer.x, 1 - Math.exp(-dt * 6));
    pointer.sy = lerp(pointer.sy, pointer.y, 1 - Math.exp(-dt * 6));
    pointer.speed *= Math.exp(-dt * 2.5);
    copies.forEach((el, i) => {
      const t = state.pos - i, last = i === copies.length - 1;
      const o = smooth(-0.22, -0.02, t) * (last ? 1 : 1 - smooth(0.42, 0.62, t));
      el.style.opacity = o.toFixed(3);
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      el.style.transform = `translate3d(0,${((1 - smooth(-0.22, 0, t)) * 60 - (last ? 0 : smooth(0.42, 0.62, t)) * 60).toFixed(1)}px,0)`;
    });
    const near = Math.min(chapterIds.length - 1, Math.round(state.pos + 0.1));
    navLinks.forEach((a, i) => (i === near ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    update(state);
  };

  let last = 0, manual = false;
  const loop = (now) => {
    if (manual) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    // Trade sharpness for smoothness when the graphics chip falls behind.
    slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 45 && quality > 0.5) { quality *= 0.8; slow = 0; measure(); }
    if (!document.hidden) step(dt);
  };
  measure();
  document.fonts?.ready.then(measure);
  state.pos = readScroll();
  requestAnimationFrame(loop);
  document.documentElement.classList.add('ready');
  // Lets a script drive the scene frame by frame, for recordings and tests.
  window.world = { state, step, hold: () => { manual = true; }, measure };
  return { state, onPress: (f) => listeners.push(f) };
}

/** Sound starts off. `make(ctx, out)` builds the graph once and returns an update. */
export function soundToggle(make) {
  const button = document.querySelector('#sound');
  let ctx, gain, api, on = false;
  button.addEventListener('click', async () => {
    try {
      if (!ctx) { ctx = new AudioContext(); gain = ctx.createGain(); gain.gain.value = 0; gain.connect(ctx.destination); api = make(ctx, gain); }
      await ctx.resume();
      on = !on;
      gain.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.2);
      button.textContent = on ? 'Sound is on' : 'Sound is off';
      button.setAttribute('aria-pressed', String(on));
    } catch { button.textContent = 'No sound here'; }
  });
  return { get on() { return on; }, call: (name, ...args) => { if (on) api?.[name]?.(...args); } };
}

export const noiseBuffer = (ctx, seconds = 2) => {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), d = b.getChannelData(0);
  let v = 0;
  for (let i = 0; i < d.length; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; }
  return b;
};

export function makeRenderer(options = {}) {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true, powerPreference: 'high-performance', ...options });
    return renderer;
  } catch (error) {
    // The text is real HTML, so without WebGL the page is still a portfolio.
    document.documentElement.classList.add('no-webgl', 'ready');
    throw error;
  }
}

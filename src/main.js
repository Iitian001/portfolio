import * as THREE from 'three';
import Lenis from 'lenis';
import { buildPost } from './post.js';
import { makeSwarm } from './swarm.js';
import { PAGES, PROMPTS, makeScenes } from './scenes.js';
import { certificates } from './data/certificates.js';
import { openSource, pullUrl } from './data/openSource.js';
import { site } from './data/site.js';
import { skills } from './data/skills.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, hash = location.hash.slice(1), out = 'target="_blank" rel="noreferrer"';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const PRS = openSource.flatMap((o) => o.pulls.map((p) => ({ ...p, repo: o.repo, name: o.name })));
$('.prs').innerHTML = openSource.map((o) => `<li class="repo">${o.name}</li>${o.pulls.map((p) => `<li><a href="${pullUrl(o.repo, p.number)}" ${out}>${p.title}</a></li>`).join('')}`).join('');
$('.skills').innerHTML = skills.map((k) => `<li><button type="button">${k.name}</button></li>`).join('');
$('.certs').innerHTML = certificates.map((c) => `<li>${c.url ? `<a href="${c.url}" ${out}>${c.title}</a>` : c.title}<span>${c.issuer}</span></li>`).join('');

const gl = (() => { try { return new THREE.WebGLRenderer({ canvas: $('canvas'), antialias: false, powerPreference: 'high-performance' }); } catch { return null; } })();
if (gl && gl.capabilities.maxVertexTextures > 4) start(); else root.classList.add('flat');

async function start() {
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; root.classList.add('live');
  gl.extensions.has('EXT_color_buffer_float'); gl.extensions.has('EXT_color_buffer_half_float');
  const touch = matchMedia('(pointer: coarse)').matches, light = touch || (navigator.hardwareConcurrency ?? 8) < 4 || innerWidth < 760, [GX, GY] = light ? [128, 100] : [208, 128];
  await Promise.all(['900 40px Unbounded', '700 20px "Familjen Grotesk"'].map((f) => document.fonts.load(f))).catch(() => {});
  const bar = $('.wait i'), swarm = makeSwarm(gl, GX, GY), { S, order, layout, say } = await makeScenes(gl, GX, GY, (k) => { bar.style.transform = `scaleX(${k})`; }), post = buildPost();
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.5, 60), { shared, sim, draw, wav, wallU } = swarm; scene.add(swarm.wall, swarm.mesh);
  const caps = $$('main > section'), main = $('main'), HOLD = [0.7, 1.7, 2, 1.7, 1.5, 1.7, 1.3, 1.1, 0.6], MOVE = 0.95, starts = []; let sum = 0; HOLD.forEach((h) => { starts.push(sum); sum += h + MOVE; }); const total = sum - MOVE;
  const st = { time: 0, s: 0, i: 0, prog: 0, off: 0, want: false, scale: 1, open: 0, edge: -9, back: 1, hover: -1, pr: -1, skill: 0 }; let VW = 1, VH = 1, W = 1, H = 1, base = 1;
  const lenis = still ? null : new Lenis({ lerp: 0.09, wheelMultiplier: 0.95, anchors: false });

  const size = () => { gl.setPixelRatio(1); const w = Math.round(W * base * st.scale), h = Math.round(H * base * st.scale); gl.setSize(w, h, false); post.resize(w, h); };
  function measure() {
    const keep = st.s; W = innerWidth; H = innerHeight; VH = 2 * 10 * Math.tan((17.5 * Math.PI) / 180); VW = (VH * W) / H; base = Math.min(devicePixelRatio || 1, light ? 1.5 : 1.75); cam.aspect = W / H; cam.updateProjectionMatrix(); size(); swarm.resize(W / H); sim.view.value.set(VW, VH); wallU.view.value.set(VW, VH);
    main.style.height = `${(total + 1) * H}px`; caps.forEach((c, i) => { c.style.top = `${(starts[i] - 0.3) * H}px`; c.style.height = `${(HOLD[i] + 0.6) * H}px`; });
    const list = $('.prs'), rows = $$('.prs a').map((a) => { let y = a.offsetHeight / 2, e = a; while (e && e !== document.body) { y += e.offsetTop; e = e.offsetParent; } return y / H; }); list.dataset.n = rows.length; const step = (rows[4] - rows[0]) / 4; layout(VW, VH, { h: H, rows: { top: rows[0], step, gap: rows[5] - rows[4] - step } });
    shared.curves.value = S['open-source'].curves; swarm.wake(); lenis?.resize(); if (keep) scrollTo(0, keep * H);
  }

  // Pointer: a real one, or a wandering one when nobody is steering ---------------
  const pt = { x: 0, y: 0, px: 0, py: 0, sx: 0, sy: 0, seen: -9, over: true, inside: false }, m3 = new THREE.Vector3(), mouse = new THREE.Vector2(99, 99), was = new THREE.Vector2(99, 99), drag = new THREE.Vector2(), uvNow = new THREE.Vector2(9, 9), uvWas = new THREE.Vector2(9, 9);
  const seePointer = (e) => { pt.x = (e.clientX / W) * 2 - 1; pt.y = 1 - (e.clientY / H) * 2; pt.seen = st.time; pt.inside = true; };
  addEventListener('pointermove', seePointer, { passive: true }); addEventListener('pointerdown', seePointer, { passive: true }); addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) seePointer(t); }, { passive: true }); document.addEventListener('pointerleave', () => { pt.inside = false; });
  const plane = (x, y, z = 0) => { m3.set(x, y, 0.5).unproject(cam).sub(cam.position); const k = (z - cam.position.z) / m3.z; return [cam.position.x + m3.x * k, cam.position.y + m3.y * k]; };
  let nth = 0; const shock = (x, y, amp = 1) => { if (still) return; nth = (nth + 1) % 3; sim.shock.value[nth].set(x, y, 0.001, amp); };

  // Slabs: the ten pages and the five certificates ---------------------------------
  const slabS = Array.from({ length: 10 }, () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, k: 1, h: 0 })), corners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]; let spinAt = 0, spinV = 0;
  const slabHit = (s) => { let best = -1, z = -1e9; for (let k = 0; k < s.count; k++) { const o = slabS[k], c = Math.cos(o.yaw), n = Math.sin(o.yaw), w = (s.w / 2) * o.k, h = (s.h / 2) * o.k; [[-w, -h], [w, -h], [w, h], [-w, h]].forEach(([a, b], i) => corners[i].set(o.x + a * c, o.y + b, o.z - a * n).project(cam)); let inside = true, sign = 0; for (let i = 0; i < 4; i++) { const a = corners[i], b = corners[(i + 1) % 4], q = (b.x - a.x) * (pt.y - a.y) - (b.y - a.y) * (pt.x - a.x); if (!sign) sign = Math.sign(q); else if (Math.sign(q) !== sign) inside = false; } if (inside && sign > 0 && o.z > z) { z = o.z; best = k; } } return best; };
  function placeSlabs(s, loc, dt, live) {
    const A = S.area, n = s.count, ui = s.id === 'ui'; let hot = live && pt.over && pt.inside && !ghost ? (st.hover >= 0 && slabHit(s) === st.hover ? st.hover : slabHit(s)) : -1; if (forced >= 0 && live) hot = forced; st.hover = hot;
    if (ui) { spinV += ((hot >= 0 || still ? 0 : 0.16) - spinV) * Math.min(1, dt * 4); spinAt += spinV * dt; }
    for (let k = 0; k < n; k++) {
      const o = slabS[k], on = k === hot, h = hot >= 0; let x, y, z, yaw, pitch = 0, scale = 1;
      if (ui) { const R = S.wide ? 4.4 : 3, a = ((((k / n) * Math.PI * 2 - spinAt - loc * 3.6 + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI; x = A.x + Math.sin(a) * R * (S.wide ? 0.92 : 0.7); y = A.y + Math.sin(a * 2 + k) * 0.18 + (k % 2 ? 0.62 : -0.62) * (S.wide ? 1 : 0.7); z = Math.cos(a) * R - R - 0.2; yaw = a * 0.86; if (h && !on) { x += Math.sign(x - slabS[hot].x || 1) * 0.55; z -= 0.8; } }
      else { const t = k - 2, open = S.wide ? 1 : 0.2; x = A.x + t * 1.28 * open - (S.wide ? 0.1 : 0); y = A.y + (S.wide ? -Math.abs(t) * 0.14 : t * -0.62); z = -1.1 + k * 0.17 - Math.abs(t) * 0.1; yaw = -t * 0.24 * open; if (h && !on) { x += Math.sign(k - hot) * 0.5; z -= 0.5; } }
      if (on) { x = mix(x, A.x, 0.85); y = mix(y, A.y, 0.6); z = 1.55; scale = S.wide ? 1.14 : 1.06; const lx = clamp((mouse.x - o.x) / s.w, -0.6, 0.6), ly = clamp((mouse.y - o.y) / s.h, -0.6, 0.6); yaw = lx * 0.62; pitch = -ly * 0.5; }
      const q = Math.min(1, dt * (on ? 7 : 5)); o.x += (x - o.x) * q; o.y += (y - o.y) * q; o.z += (z - o.z) * q; const dy = Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw)); o.yaw += Math.abs(dy) > 2.6 ? dy : dy * q; if (Math.abs(x - o.x) > 6) { o.x = x; o.z = z; } o.pitch += (pitch - o.pitch) * q; o.k += (scale - o.k) * q; o.h += ((on ? 1 : 0) - o.h) * q; shared.slab.value[k].set(o.x, o.y, o.z, o.yaw); shared.slabQ.value[k].set(o.k, o.pitch, o.h, 0);
    }
  }
  let forced = -1, ghost = false;

  // ArtBloom: brush the next picture in ----------------------------------------------
  const PX = 18, PY = 27, painted = new Uint8Array(PX * PY); let paintLeft = PX * PY, pic = 0, lock = 0; const promptEl = $('.prompt'); let typedFor = -1, typedAt = 0;
  const nextPic = () => { pic = (pic + 1) % PROMPTS.length; painted.fill(0); paintLeft = PX * PY; };
  const brush = (dt) => { const p = S.work, [bw] = p.dim, w = bw / p.cell[0], h = p.dim[1] / p.cell[1], r = VH * 0.078, x0 = S.area.x - w / 2, y0 = S.area.y - h / 2; lock -= dt; if (lock > 0) return; for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const q = j * PX + i; if (painted[q]) continue; const x = x0 + ((i + 0.5) / PX) * w, y = y0 + ((j + 0.5) / PY) * h, ax = was.x, ay = was.y, dx = mouse.x - ax, dy = mouse.y - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / Math.max(1e-6, dx * dx + dy * dy)); if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < r) { painted[q] = 1; paintLeft--; } }
    if (paintLeft < PX * PY * 0.42 && !flood) flood = 0.001; };
  let flood = 0; const floodStep = (dt) => { if (!flood) return; flood += dt; if (flood > 1.5) { flood = 0; nextPic(); S.work.show = [pic, (pic + 1) % PROMPTS.length]; sim.reset.value = 1; wav.clear.value = 1; lock = 0.3; } };

  // Open source: a list on the left, a river for each line of it ------------------------
  const hello = `${touch ? 'Tap' : 'Point at'} a stream to see what it changed.`, prA = $$('.prs a'), about = $('.pr-about'), TONE = ['#38f2c2', '#27d3ff', '#6ea8ff', '#8fffe0', '#4df58a', '#ff9a2e', '#ff6a3d', '#ffd23d', '#ff4f7a', '#ffb067', '#ff7b1f', '#ffe27a', '#41e8d8', '#ff8a33']; TONE.forEach((t, i) => draw.tone.value[i].set(t).multiplyScalar(1.25)); prA.forEach((a, i) => a.style.setProperty('--c', TONE[i]));
  let prForced = -1; prA.forEach((a, i) => { ['pointerenter', 'focus'].forEach((e) => a.addEventListener(e, () => { prForced = i; })); ['pointerleave', 'blur'].forEach((e) => a.addEventListener(e, () => { prForced = -1; })); });
  const lineNear = () => { let best = -1, bd = 0.075; const v = new THREE.Vector3(); S['open-source'].lines.forEach((c, i) => { for (let t = 0; t <= 0.7; t += 0.07) { c.getPoint(t, v).project(cam); const d = Math.hypot((v.x - pt.x) * (W / H), v.y - pt.y); if (d < bd) { bd = d; best = i; } } }); return best; };
  const setPR = (i) => { if (i === st.pr) return; st.pr = i; prA.forEach((a, k) => a.classList.toggle('on', k === i)); about.textContent = i < 0 ? hello : PRS[i].summary; }; setPR(-1); about.textContent = hello;

  // Skills: point at one and the blocks spell it ----------------------------------------
  const sk = $$('.skills button'); let skNext = 2.6, skHeld = false; const setSkill = (i, by) => { if (i === st.skill && !by) return; st.skill = i; sk.forEach((b, k) => b.classList.toggle('on', k === i)); say('about', skills[i].name); if (S.order2 === 'about') shock(0, S.about.at[1], 0.35); }; sk.forEach((b, i) => { ['pointerenter', 'focus', 'click'].forEach((e) => b.addEventListener(e, () => { skHeld = true; if (i !== st.skill) setSkill(i, true); })); b.addEventListener('pointerleave', () => { skHeld = false; skNext = 3; }); });

  const tag = $('.here'), split = $$('.split span'), marks = $('.marks'), nav = $$('header nav a'); let seen = -1;
  function setScene(i) { if (i === seen) return; seen = i; const s = order[i]; S.order2 = s.id; root.style.setProperty('--ink', s.text); root.style.setProperty('--paper', s.text === '#fff' ? '#0b0b0e' : '#fff'); root.dataset.at = s.id; nav.forEach((a) => (a.getAttribute('href') === `#${s.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); }
  const go = (id, quick) => { const i = order.findIndex((o) => o.id === id), y = Math.min(total, starts[i] + (i ? 0.12 : 0)) * H; if (lenis && !quick) lenis.scrollTo(y, { duration: clamp(Math.abs(y / H - st.s) * 0.35, 1.2, 3.2), easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2) }); else { lenis?.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); } };

  const bgA = new THREE.Color(), bgB = new THREE.Color();
  const feed = (s, q) => { shared[`P${q}`].value = s.P; shared[`E${q}`].value = s.E; shared[`kind${q}`].value = s.kind; shared[`dim${q}`].value.set(...s.dim, 0); shared[`relief${q}`].value = s.relief * (s.id === 'top' ? st.open : 1); draw[`atlas${q}`].value = s.atlas.t ?? S.top.atlas.t; (s.atlas.tiles ?? []).forEach((t, i) => draw[`tile${q}`].value[i].copy(t)); draw[`cell${q}`].value.set(...s.cell); draw[`show${q}`].value.set(...s.show); draw[`ink${q}`].value.set(s.ink); draw[`side${q}`].value.set(s.side); };
  const F = new THREE.Vector4();

  function step(dt) {
    st.time += dt; shared.time.value = st.time; shared.calm.value = still ? 0 : 1; st.s = clamp(scrollY / H, 0, total); let i = 0; while (i < order.length - 1 && st.s >= starts[i + 1]) i++; const a = st.s - starts[i], raw = i < order.length - 1 ? clamp((a - HOLD[i]) / MOVE) : 0; st.i = i; st.prog = still ? (raw > 0.5 ? 1 : 0) : raw; const near = st.prog > 0.5 ? i + 1 : i, A = order[i], B = order[Math.min(i + 1, order.length - 1)], N = order[near], loc = near === i ? clamp(a / HOLD[i]) : 0, at = Math.min(1, Math.abs(st.prog * 2 - 1)); setScene(near); st.open += ((st.time > 1.1 || still ? 1 : 0) - st.open) * Math.min(1, dt * 1.6);
    // Pointer
    ghost = !pt.inside || st.time - pt.seen > 3.2; const over = pt.over || ghost; if (ghost && !still) { const t = st.time * 0.9, g = N.kind === 0 && N.id !== 'top' ? [S.area.x / VW * 2, S.area.y / VH * 2, S.wide ? 0.34 : 0.62, S.wide ? 0.72 : 0.4] : N.id === 'top' ? [0, S.wide ? -0.5 : -0.62, 0.85, 0.3] : [0, S.wide ? 0.1 : 0.2, 0.7, 0.45]; const fade = N.id === 'work' ? 1.35 : 0.8; pt.x += (g[0] + Math.sin(t * fade * 1.3) * g[2] - pt.x) * Math.min(1, dt * 3); pt.y += (g[1] + Math.sin(t * fade * 1.9 + 1) * g[3] - pt.y) * Math.min(1, dt * 3); }
    pt.sx += (pt.x - pt.sx) * Math.min(1, dt * 3.2); pt.sy += (pt.y - pt.sy) * Math.min(1, dt * 3.2); const bump = Math.sin(st.prog * Math.PI); pt.sx = clamp(pt.sx, -1, 1); pt.sy = clamp(pt.sy, -1, 1); const sway = still ? 0 : S.wide ? 1 : 0.35; cam.position.set(pt.sx * 0.95 * sway, pt.sy * 0.55 * sway, 10 - bump * 1.3); cam.up.set(Math.sin(bump * 0.09), Math.cos(bump * 0.09), 0); cam.lookAt(pt.sx * (still ? 0 : 0.12), 0, 0); cam.updateMatrixWorld();
    was.copy(mouse); mouse.set(...plane(pt.x, pt.y)); if (was.x > 90) was.copy(mouse); drag.lerp(m3.set((mouse.x - was.x) / Math.max(dt, 0.004), (mouse.y - was.y) / Math.max(dt, 0.004), 0), Math.min(1, dt * 18)); drag.clampLength(0, 11); uvWas.copy(uvNow); uvNow.set(mouse.x / VW + 0.5, mouse.y / VH + 0.5); if (uvWas.x > 5) uvWas.copy(uvNow); wav.stroke.value.set(uvWas.x, uvWas.y, uvNow.x, uvNow.y); const speed = drag.length(); wav.force.value = over && !still ? Math.min(0.16, speed * 0.016) : 0; wav.keep.value = N.paint ? 1 : 0.94; wav.brush.value = flood ? 0.1 + flood * 1.5 : 0.085;
    sim.mouse.value.copy(mouse); sim.drag.value.copy(drag).multiplyScalar(still ? 0 : 1); sim.on.value += ((over && !still ? (ghost && !N.paint ? 0.55 : 1) : 0) - sim.on.value) * Math.min(1, dt * 6); F.set(...N.feel); sim.feel.value.lerp(F, Math.min(1, dt * 5)); sim.reach.value += (N.reach * (S.wide ? 1 : 0.72) - sim.reach.value) * Math.min(1, dt * 5); sim.ripple.value = still ? 0 : N.ripple; sim.kick.value += ((N.kick ?? 1) - sim.kick.value) * Math.min(1, dt * 5); sim.paint.value = N.paint ? 1 : 0; sim.cut.value = N.cut ? 1 : 0; sim.shock.value.forEach((q) => { if (q.w > 0) { q.z += dt; if (q.z > 3) q.w = 0; } });
    // Rooms with their own rules
    if (N.id === 'work') { if (still) S.work.show = [Math.min(3, Math.floor(loc * 4)), 0]; else { if (over) brush(dt); floodStep(dt); } const line = PROMPTS[flood || paintLeft < PX * PY * 0.8 ? S.work.show[1] : S.work.show[0]][1]; if (line !== typedFor) { typedFor = line; typedAt = st.time; } promptEl.textContent = line.slice(0, still ? 999 : Math.floor((st.time - typedAt) * 46)); } else if (flood) flood = 0;
    for (const s of [A, B]) if (s.kind === 1) placeSlabs(s, s === N ? loc : s === B ? 0 : 1, dt, s === N && at > 0.9); if (N.kind !== 1) st.hover = -1; const link = N.id === 'ui' && st.hover >= 0; tag.textContent = link ? PAGES[st.hover][1] : ''; tag.style.transform = `translate(${((pt.x + 1) / 2) * W}px, ${((1 - pt.y) / 2) * H}px)`;
    const D = N.id === 'local-dive', dark = st.want && D && at > 0.3 ? 1 : 0; st.off += (dark - st.off) * Math.min(1, dt * (dark ? 5 : 9)); draw.dark.value = st.off < 0.004 ? 0 : st.off; shared.rock.value += ((st.want ? -0.34 : 0.34) - shared.rock.value) * Math.min(1, dt * 16); draw.lamp.value.set(mouse.x, mouse.y, 1.5); marks.classList.toggle('on', D && at > 0.92 && !st.want); { const p = S.plate, q = m3.set(p.x - p.w * 0.56, p.y + p.h * 0.55, 0.6).project(cam), x = ((q.x + 1) / 2) * W, y = ((1 - q.y) / 2) * H; q.set(p.x + p.w * 0.56, p.y - p.h * 0.55, 0.6).project(cam); marks.style.cssText = `left:${x}px;top:${y}px;width:${((q.x + 1) / 2) * W - x}px;height:${((1 - q.y) / 2) * H - y}px`; }
    if (N.cut) { const c = S.craft, goal = pt.inside && !ghost && over ? mouse.x : c.x - c.w * 0.62 + c.w * 1.24 * (still ? (loc > 0.4 ? 1 : 0) : ease(0.05, 0.85, loc)); st.edge += (goal - st.edge) * Math.min(1, dt * 7); const f = clamp((st.edge - c.x + c.w / 2) / c.w); split[0].style.opacity = ease(0.95, 0.6, f); split[1].style.opacity = ease(0.05, 0.4, f); const q = m3.set(c.x - c.w / 2, c.y + c.h / 2, 0).project(cam), x = ((q.x + 1) / 2) * W, y = ((1 - q.y) / 2) * H; q.set(c.x + c.w / 2, c.y + c.h / 2, 0).project(cam); $('.split').style.cssText = `left:${x}px;top:${y}px;width:${((q.x + 1) / 2) * W - x}px`; } else st.edge = S.craft.x - S.craft.w * 0.65; sim.edge.value = st.edge;
    const os = N.id === 'open-source'; if (os) setPR(prForced >= 0 ? prForced : !ghost && pt.over ? lineNear() : -1); const sw = shared.swell.value; for (let k = 0; k < 14; k++) { const g = !os || st.pr < 0 ? 0 : k === st.pr || k === (st.pr < 5 ? 12 : 13) ? 1 : 0; sw[k] += (g * (k > 11 ? 0.35 : 1) - sw[k]) * Math.min(1, dt * 6); } draw.faint.value += ((os && st.pr >= 0 ? 1 : 0) - draw.faint.value) * Math.min(1, dt * 6);
    if (N.id === 'about' && !skHeld && at > 0.9 && !still) { skNext -= dt; if (skNext < 0) { skNext = 2.7; setSkill((st.skill + 1) % skills.length); } }
    { const w = N.kind === 3 ? N : A.kind === 3 ? A : B; if (w.kind === 3) shared.turn.value.set(still ? 0 : pt.sx * 0.34, still ? 0 : -pt.sy * 0.2, ...w.at); }
    draw.foil.value = (A.foil ? 1 - st.prog : 0) + (B.foil && A !== B ? st.prog : 0) + (N.foil && A === B ? 1 : 0);
    feed(A, 'A'); feed(B, 'B'); shared.prog.value = A === B ? 0 : st.prog; bgA.set(A.bg); bgB.set(B.bg); wallU.bg.value.copy(bgA).lerp(bgB, ease(0.25, 0.75, st.prog));
    swarm.aim(cam); swarm.simulate(dt); $('canvas').style.cursor = link || (D && onPlate()) || (os && st.pr >= 0) ? 'pointer' : '';
    caps.forEach((c, k) => { const on = k === near && at > 0.62 && (k > 0 || st.time > 0.7); if (c._on !== on) { c._on = on; c.classList.toggle('on', on); } }); post.u.time.value = (st.time * 7.3) % 61; post.u.rush.value = still ? 0 : bump * 0.35;
  }
  const onPlate = () => pt.over && !ghost && Math.abs(mouse.x - S.plate.x) < S.plate.w / 2 && Math.abs(mouse.y - S.plate.y) < S.plate.h / 2;
  const paint = () => { swarm.shade(); gl.setRenderTarget(post.rt); gl.clear(); gl.render(scene, cam); post.render(gl); };

  // Local Dive finds the switch, asks, and only then presses it
  const says = $('.says'), yes = $('.allow'), no = $('.no'), ask = () => { says.textContent = st.want ? 'Done. Now use your pointer as a lamp.' : 'I found the light switch. May I turn it off?'; yes.textContent = st.want ? 'Lights back on' : 'Allow'; no.hidden = st.want; }, flip = () => { st.want = !st.want; ask(); shock(S.plate.x, S.plate.y, 0.9); };
  yes.addEventListener('click', flip); no.addEventListener('click', () => { says.textContent = 'All right. I will not touch it.'; no.hidden = true; }); ask();

  const visit = (href) => { const a = Object.assign(document.createElement('a'), { href, target: '_blank', rel: 'noreferrer' }); document.body.append(a); a.click(); a.remove(); };
  const cv = $('canvas'); addEventListener('pointermove', (e) => { pt.over = !e.target.closest?.('form, .skills'); }, { passive: true });
  cv.addEventListener('click', (e) => { seePointer(e); mouse.set(...plane(pt.x, pt.y)); const id = seen >= 0 ? order[seen].id : ''; if (id === 'ui' && st.hover >= 0) return visit(`https://ui.artbloom.tech/artbloom/templates/${PAGES[st.hover][0]}`); if (id === 'open-source' && st.pr >= 0) return visit(pullUrl(PRS[st.pr].repo, PRS[st.pr].number)); if (id === 'local-dive' && onPlate()) return flip(); shock(mouse.x, mouse.y, 1.25); });
  // Buttons knock on the blocks behind them
  $$('.links a, .links button').forEach((b) => b.addEventListener('pointerenter', () => { const r = b.getBoundingClientRect(); shock(...plane(((r.left + r.width / 2) / W) * 2 - 1, 1 - ((r.top + r.height / 2) / H) * 2), 0.55); }));

  // Contact: the blocks spell what is typed, the form sends it
  const form = $('.contact form'), text = $('textarea', form), mail = $('input[type=email]', form), hint = $('.hint', form), send = $('button', form); let thanks = false, busy = false, late = 0; const spell = () => { const t = text.value.trim().replace(/\s+/g, ' ').slice(0, 90) || (thanks ? 'Thank you' : 'Write to me'); if (t !== S.contact.spelled) say('contact', t); };
  text.addEventListener('input', () => { thanks = false; hint.textContent = ''; clearTimeout(late); late = setTimeout(spell, 60); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return; const message = text.value.trim(); if (!message) { hint.textContent = 'Write something first.'; text.focus({ preventScroll: true }); return; } if (!mail.value.trim() || !mail.checkValidity()) { hint.textContent = 'I need an email address to reply to.'; mail.focus({ preventScroll: true }); return; }
    busy = send.disabled = true; send.textContent = 'Sending'; const data = new FormData(form); Object.entries({ access_key: site.web3formsKey, subject: 'New message from shreyashmishra.in', message }).forEach(([k, v]) => data.set(k, v)); const ok = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: data }).then(async (r) => r.ok && (await r.json()).success !== false).catch(() => false);
    busy = send.disabled = false; send.textContent = 'Send it'; if (ok) { text.value = ''; thanks = true; hint.textContent = 'Sent. I will write back.'; spell(); shock(...S.contact.at, 1.4); } else hint.textContent = `That did not send. Try again, or write to ${site.email}.`;
  });

  $$('a[href^="#"]').forEach((l) => l.addEventListener('click', (e) => { const id = l.getAttribute('href').slice(1); if (!S[id]) return; e.preventDefault(); history.replaceState(null, '', `#${id}`); go(id); })); caps.forEach((c) => c.addEventListener('focusin', () => { if (!c._on) go(c.id, true); })); addEventListener('hashchange', () => { const id = location.hash.slice(1); if (S[id]) go(id, true); });
  let last = [innerWidth, innerHeight]; addEventListener('resize', () => { const n = [innerWidth, innerHeight]; if (n[0] === last[0] && Math.abs(n[1] - last[1]) < 140 && touch) return; last = n; measure(); });
  let held = false, prev = 0, slow = 0; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); held = true; root.classList.remove('live'); root.classList.add('flat'); });
  const frame = (now) => { if (held) return; const ms = Math.min(100, now - (prev || now - 16)); prev = now; lenis?.raf(now); step(Math.max(0.004, ms / 1000)); paint(); if (st.time > 2 && ms < 90) { slow = ms > 23 ? slow + 1 : Math.max(0, slow - 0.4); if (slow > 14 && st.scale > 0.5) { st.scale = Math.max(0.5, st.scale - 0.125); slow = 0; size(); } } requestAnimationFrame(frame); };
  measure(); sk[0].classList.add('on'); const again = () => { if (S[hash]) go(hash, true); }; again(); requestAnimationFrame(() => requestAnimationFrame(again));
  root.classList.add('ready'); window.world = { st, S, order, starts, HOLD, total, step, paint, go, pt, cam, shock, seek: (s) => { lenis?.scrollTo(s * H, { immediate: true, force: true }); scrollTo(0, s * H); }, hold: () => { held = true; }, force: (k) => { forced = k; } }; requestAnimationFrame(frame);
}

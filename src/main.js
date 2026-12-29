import * as THREE from 'three';
import Lenis from 'lenis';
import scene from './building/scene.json';
import { buildBuilding, buildMirror, glow } from './building.js';
import { buildExhibits } from './exhibits.js';
import { makePath } from './path.js';
import { buildPost } from './post.js';
import { certificates } from './data/certificates.js';
import { openSource, pullUrl } from './data/openSource.js';
import { site } from './data/site.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, caps = $$('main > section'), main = $('main'), canvas = $('canvas'), hash = location.hash.slice(1);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

// Lists that come from the data files
$('.pulls').innerHTML = openSource.flatMap((o) => o.pulls.map((p) => `<li><a href="${pullUrl(o.repo, p.number)}" target="_blank" rel="noreferrer">${o.name}: ${p.title}</a></li>`)).join('');
$('.certs').innerHTML = certificates.map((c) => `<li>${c.url ? `<a href="${c.url}" target="_blank" rel="noreferrer">${c.title}</a>` : c.title}<span>${c.issuer}</span></li>`).join('');

const gl = (() => { try { return new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { return null; } })();
if (gl) start(); else root.classList.add('flat');

async function start() {
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.setClearColor(0x010206, 1); gl.info.autoReset = false;
  root.classList.add('live');
  const manager = new THREE.LoadingManager(), loader = new THREE.TextureLoader(manager), bar = $('.wait i'); let first = true;
  manager.onProgress = (_, n, all) => { if (first) bar.style.transform = `scaleX(${n / all})`; };
  const upload = [], tune = (t, light) => { t.colorSpace = light ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = light ? 4 : 8; t.generateMipmaps = !light; t.minFilter = light ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; return t; };
  // Light textures come back at once and fill in; pictures come back when ready
  const texture = (url, light) => (light ? tune(loader.load(url), true) : new Promise((ok) => { loader.load(url, (t) => { upload.push([tune(t), ok]); }); }));
  await Promise.all([document.fonts.load('700 40px "Familjen Grotesk"'), document.fonts.load('500 40px "Familjen Grotesk"')]).catch(() => {});

  const world = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 0.08, 900), path = makePath(), { rooms, passages } = buildBuilding(world, texture), ex = buildExhibits(rooms, texture), mirror = buildMirror(), post = buildPost();
  const state = { time: 0, s: 0, sv: 0, want: false, off: 0, rise: 0, along: 0, power: 0, intro: still ? 1 : 0, scale: 1, ax: 0, ay: 0 };
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), pt = { x: 0, y: 0, sx: 0, sy: 0 }, up = new THREE.Vector3(); let VW = 1, VH = 1, base = 1;

  const lenis = still ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: false });
  // A link into a room lands where its caption and exhibit are both in view
  const go = (id, quick) => { const c = caps.find((x) => x.id === id), y = Math.min(path.total, path.ids[id] + Number(c.dataset.rest ?? 0)) * VH; if (lenis && !quick) lenis.scrollTo(y, { duration: 2.6, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2) }); else { lenis?.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); state.s = y / VH; } };

  const size = () => { gl.setPixelRatio(1); const w = Math.round(VW * base * state.scale), h = Math.round(VH * base * state.scale); gl.setSize(w, h, false); post.resize(w, h); mirror.resize(w * 0.5, h * 0.5); };
  function measure() {
    const keep = path.total ? state.s : null; VW = innerWidth; VH = innerHeight; path.fit(VW / VH); base = Math.min(devicePixelRatio || 1, VW < 760 ? 1.6 : 1.75); size(); main.style.height = `${(path.total + 1) * VH}px`;
    caps.forEach((c) => { const [a, b] = c.dataset.at.split(',').map(Number), y0 = path.ids[c.id] + a; c._a = y0; c._b = path.ids[c.id] + b; c.style.top = `${c._a * VH}px`; c.style.height = `${(c._b - c._a) * VH}px`; });
    lenis?.resize(); if (keep !== null && Math.abs(scrollY / VH - keep) > 0.02) scrollTo(0, keep * VH);
  }

  const roomAt = (x) => clamp(Math.floor((x + 1.2) / scene.adv), 0, 7), marks = $$('header a[data-room]'), label = $('.here'); let room = -1;
  const setRoom = (i) => { if (i === room) return; room = i; marks.forEach((m, j) => { m.classList.toggle('on', j === i); if (j === i) m.setAttribute('aria-current', 'true'); else m.removeAttribute('aria-current'); }); label.textContent = i < 0 ? '' : marks[i].dataset.name; };

  function step(dt) {
    state.time += dt; glow.time.value = state.time; const goal = scrollY / VH, before = state.s;
    // With reduced motion the camera cuts between resting views instead of travelling
    state.s = still ? rest(goal) : goal; state.sv += (Math.abs(state.s - before) / Math.max(dt, 0.001) - state.sv) * Math.min(1, dt * 6);
    state.intro = Math.min(1, state.intro + dt / 3.4); state.power = still ? 1 : Math.max(state.power, ease(0, 0.42, state.intro) * 0.13 + ease(0.36, 1, state.intro) * 0.87); glow.power.value = state.power;
    let fov = path.sample(state.s, pos, look); const n = path.total, rise = ease(n - 1.75, n - 0.7, state.s); state.rise = rise; glow.rise.value = rise;
    const a = VW / VH, wide = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.max(1, 1.02 / a)) * (180 / Math.PI); if (rise < 1) fov = THREE.MathUtils.lerp(Math.min(wide, 80), fov, rise);
    const back = (1 - ease(0, 1, state.intro)) ** 1.4; pos.x -= back * 9.2; look.y += back * 0.5;
    pt.sx += (pt.x - pt.sx) * Math.min(1, dt * 3); pt.sy += (pt.y - pt.sy) * Math.min(1, dt * 3);
    if (!still && rise < 0.5) { pos.y += Math.sin(state.time * 0.7) * 0.012; pos.z += Math.sin(state.time * 0.43) * 0.02; }
    const turn = ease(n - 0.95, n - 0.05, state.s); up.set(0, 1, 0); if (rise > 0) up.lerp(path.tall ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, -1), Math.max(turn, rise * 0.25)).normalize();
    cam.position.copy(pos); cam.up.copy(up); cam.lookAt(look); if (rise < 1) { cam.rotateY(-pt.sx * 0.055 * (1 - rise)); cam.rotateX(-pt.sy * 0.035 * (1 - rise)); }
    if (Math.abs(cam.fov - fov) > 0.001 || cam.aspect !== a) { cam.fov = fov; cam.aspect = a; cam.updateProjectionMatrix(); }
    // The view slides aside so that a caption never covers what it is about
    const on = caps.find((c) => c._on), tall = a < 1, sx = on && !tall && rise < 0.05 ? Number(on.dataset.shift ?? 0.3) : 0, sy = on && tall && rise < 0.05 ? Number(on.dataset.lift ?? 0.34) : 0, k = Math.min(1, dt * 2.6); state.ax += (sx - state.ax) * k; state.ay += (sy - state.ay) * k;
    cam.projectionMatrix.elements[8] = -state.ax; cam.projectionMatrix.elements[9] = -state.ay; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
    const lights = state.want && rise < 0.05 ? 1 : 0; state.off += (lights - state.off) * Math.min(1, dt * (lights ? 9 : 14)); if (Math.abs(lights - state.off) < 0.002) state.off = lights;
    const at = roomAt(pos.x); state.along = ex.along(cam); rooms.forEach((r, i) => { r.group.visible = rise > 0.02 || Math.abs(i - at) <= 1; }); passages.forEach((p, i) => { p.visible = rise > 0.02 || i === at || i === at - 1; });
    ex.ticks.forEach((f) => f(dt, cam, state)); glow.reflOn.value = 1 - rise; setRoom(rise > 0.3 ? -1 : at);
    root.classList.toggle('lit', state.power > 0.1); root.classList.toggle('dark', state.off > 0.5); root.classList.toggle('risen', turn > 0.75);
    caps.forEach((c) => { const on = state.s >= c._a && state.s <= c._b && state.intro > 0.45; if (c._on !== on) { c._on = on; c.classList.toggle('on', on); } });
    post.u.time.value = (state.time * 7.3) % 61; post.u.rush.value = still ? 0 : clamp(state.sv / 3);
  }
  const rests = () => (rests.v ??= caps.map((c) => [c._a, c._b, Number(c.dataset.rest ?? 0) + path.ids[c.id]])), rest = (s) => { rests.v = null; let best = 0, d = 1e9; rests().forEach(([a, b, r]) => { const q = s < a ? a - s : s > b ? s - b : 0; if (q < d) { d = q; best = r; } }); return Math.min(best, path.total); };
  const draw = () => {
    if (upload.length) { const [t, ok] = upload.shift(); gl.initTexture(t); ok(t); }
    const floors = rooms.map((r) => r.group.children[0]); if (glow.reflOn.value > 0.01) { floors.forEach((f) => { f.material.uniforms.reflOn.value = 0; }); glow.refl.value = null; mirror.render(gl, world, cam, []); glow.refl.value = mirror.rt.texture; }
    glow.reflOn.value = 1 - state.rise; gl.setRenderTarget(post.rt); gl.clear(); gl.render(world, cam); post.render(gl); gl.info.reset();
  };

  // Resolution follows what the device can hold ------------------------------
  let slow = 0, fast = 0, prev = 0, held = false;
  const frame = (now) => {
    if (held) return; const ms = Math.min(100, now - (prev || now - 16)); prev = now; lenis?.raf(now); step(ms / 1000 || 0.016); draw();
    if (state.intro > 0.9 && ms < 90) { if (ms > 23) { slow++; fast = 0; } else { fast++; if (fast > 30) slow = 0; } if (slow > 14 && state.scale > 0.5) { state.scale = Math.max(0.5, state.scale - 0.125); slow = 0; size(); } }
    requestAnimationFrame(frame);
  };

  // Pointer: lean, hover, press ------------------------------------------------
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); ray.far = 11;
  const under = (e) => { v2.set((e.clientX / VW) * 2 - 1, 1 - (e.clientY / VH) * 2); ray.setFromCamera(v2, cam); const list = ex.hits.filter((h) => h.m.visible && rooms.some((r) => r.group.visible && r.group.getObjectById(h.m.id))); const f = ray.intersectObjects([...list.map((h) => h.m), ...rooms.filter((r) => r.group.visible).map((r) => r.group.children[0])], false)[0]; return f && list.find((h) => h.m === f.object); };
  let over = null; const setOver = (h) => { if (h === over) return; if (over?.m.material.uniforms?.hover) over.m.material.uniforms.hover.value = 0; if (over?.text) over.text.material.uniforms.c.value.setScalar(1.3); over = h; canvas.style.cursor = h ? 'pointer' : ''; if (h?.m.material.uniforms?.hover) h.m.material.uniforms.hover.value = 1; if (h?.text) h.text.material.uniforms.c.value.setScalar(2.1); };
  addEventListener('pointermove', (e) => { pt.x = (e.clientX / VW) * 2 - 1; pt.y = (e.clientY / VH) * 2 - 1; if (e.pointerType === 'mouse') setOver(e.target === canvas ? under(e) : null); }, { passive: true });
  canvas.addEventListener('click', (e) => { const h = under(e); if (!h) return; if (h.act) flip(); else open(h.url, '_blank', 'noopener'); });

  // Local Dive: it finds the switch, asks, and only then presses it -------------
  const says = $('.says'), yes = $('.allow'), no = $('.no'), ask = () => { says.textContent = state.want ? 'Done. The room is dark, so look around.' : 'I found the light switch. May I turn it off?'; yes.textContent = state.want ? 'Lights back on' : 'Allow'; no.hidden = state.want; };
  function flip() { state.want = !state.want; ask(); }
  yes.addEventListener('click', flip); no.addEventListener('click', () => { says.textContent = 'All right. I will not touch it.'; no.hidden = true; }); ask();

  // Contact: the wall takes the words, the form sends them -----------------------
  const form = $('.contact form'), text = $('textarea', form), mail = $('input[type=email]', form), hint = $('.hint', form), send = $('button', form); let thanks = false, busy = false;
  const wall = () => ex.write(text.value.trim() || (thanks ? 'Thank you' : 'Write to me')); text.addEventListener('input', () => { thanks = false; hint.textContent = ''; wall(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return; const message = text.value.trim(); if (!message) { hint.textContent = 'Write something first.'; text.focus({ preventScroll: true }); return; }
    if (!mail.value.trim() || !mail.checkValidity()) { hint.textContent = 'I need an email address to reply to.'; mail.focus({ preventScroll: true }); return; }
    busy = send.disabled = true; send.textContent = 'Sending'; const data = new FormData(form); Object.entries({ access_key: site.web3formsKey, subject: 'New message from shreyashmishra.in', message }).forEach(([k, v]) => data.set(k, v));
    const ok = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body: data }).then(async (r) => r.ok && (await r.json()).success !== false).catch(() => false);
    busy = send.disabled = false; send.textContent = 'Send it'; if (ok) { text.value = ''; thanks = true; hint.textContent = 'Sent. I will write back.'; wall(); } else hint.textContent = `That did not send. Try again, or write to ${site.email}.`;
  });

  wall();

  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const id = a.getAttribute('href').slice(1); if (!(id in path.ids)) return; e.preventDefault(); history.replaceState(null, '', `#${id}`); go(id); }));
  caps.forEach((c) => c.addEventListener('focusin', () => { if (!c._on) go(c.id, true); }));
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id in path.ids) go(id, true); });
  let last = [innerWidth, innerHeight]; addEventListener('resize', () => { const n = [innerWidth, innerHeight]; if (n[0] === last[0] && Math.abs(n[1] - last[1]) < 140 && matchMedia('(pointer: coarse)').matches) return; last = n; measure(); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); held = true; root.classList.remove('live'); root.classList.add('flat'); });

  measure(); if (hash && hash in path.ids) { state.intro = 1; state.power = 1; go(hash, true); }
  await new Promise((ok) => { const done = () => { first = false; ok(); }; if (!manager.itemStart) done(); manager.onLoad = done; setTimeout(done, 9000); }); manager.onLoad = undefined;
  // The browser does its own jump to the hash once the page has loaded, so go again
  if (hash && hash in path.ids) { go(hash, true); requestAnimationFrame(() => requestAnimationFrame(() => go(hash, true))); }
  root.classList.add('ready'); window.world = { state, path, cam, step, draw, go, world, hold: () => { held = true; }, seek: (s) => { state.intro = 1; state.power = 1; lenis?.scrollTo(s * VH, { immediate: true, force: true }); scrollTo(0, s * VH); } };
  requestAnimationFrame(frame);
}

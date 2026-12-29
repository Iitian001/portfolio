// The shapes the blocks take. Each one lists where every block goes, what is printed
// on it and how it feels under the pointer.
import * as THREE from 'three';
import { FLOW, SHEET, SLABS, WORD, table } from './swarm.js';
import { openSource } from './data/openSource.js';

const media = import.meta.glob(['./media/*.webp', '!./media/wall-*', '!./media/t-daylight.webp', '!./media/t-slate.webp'], { eager: true, query: '?url', import: 'default' });
const BIG = 'Unbounded, "Arial Black", sans-serif';
export const PROMPTS = [['hero-306', 'An aerial shot of a crystal clear turquoise cenote in Tulum'], ['hero-266', 'A watercolor of a peaceful Japanese zen garden in autumn'], ['hero-296', 'A cyberpunk samurai with a glowing katana, 90s retro anime'], ['wall-222', ''], ['hero-29', 'Product photograph of a slim unbranded aluminium soda can']].filter((p) => p[1]);
export const PAGES = [['sprig', 'Sprig'], ['assembly', 'Assembly'], ['the-descent', 'The Descent'], ['developer-room', 'Developer Room'], ['folio', 'Folio'], ['umbra', 'Umbra'], ['solstice', 'Solstice'], ['monolith-atelier', 'Monolith Atelier'], ['sillage', 'Sillage'], ['momentum', 'Momentum']];
const load = (n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = media[`./media/${n}.webp`]; });
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d', { willReadFrequently: w * h < 2e5 })]; };
const cover = (c, i, x, y, w, h) => { const s = Math.max(w / i.width, h / i.height), a = w / s, b = h / s; c.drawImage(i, (i.width - a) / 2, (i.height - b) / 2, a, b, x, y, w, h); };
const fit = (c, text, w, weight = 900, face = BIG) => { c.font = `${weight} 100px ${face}`; return (w / c.measureText(text).width) * 100; };

export async function makeScenes(gl, GX, GY, onProgress) {
  const N = GX * GY, names = ['me', ...PROMPTS.map((p) => p[0]), ...PAGES.map((p) => `t-${p[0]}`), 'before-rabbit', 'after-rabbit', 'cert1', 'cert2', 'cert3', 'cert4', 'cert5'], img = {}; let done = 0;
  await Promise.all(names.map((n) => load(n).then((i) => { img[n] = i; onProgress(++done / names.length); })));
  const small = GX < 160, max = small ? 0.62 : 1;
  const atlas = (cols, rows, w, h, list) => { w = Math.round(w * max); h = Math.round(h * max); const [cv, c] = canvas(cols * w, rows * h), tiles = list.map((f, i) => { const x = (i % cols) * w, y = Math.floor(i / cols) * h; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(c, w, h); c.restore(); return new THREE.Vector4(x / cv.width, 1 - (y + h) / cv.height, w / cv.width, h / cv.height); }); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; gl.initTexture(t); return { t, tiles }; };
  const grid = (n, aspect) => { const cols = Math.max(2, Math.floor(Math.sqrt(n * aspect))); return [cols, Math.floor(n / cols)]; };
  const read = (cols, rows, f) => { const [, c] = canvas(cols, rows); c.fillStyle = '#000'; c.fillRect(0, 0, cols, rows); f(c, cols, rows); const d = c.getImageData(0, 0, cols, rows).data; return (i, j, k = 0) => d[((rows - 1 - j) * cols + i) * 4 + k] / 255; };
  const base = () => { const P = table(GX, GY), E = table(GX, GY); for (let i = 0; i < N; i++) E.image.data[i * 4 + 2] = -1; return { P, E }; };

  const sheet = (s, w, h, cx, cy, d, height, slope) => { const [cols, rows] = grid(N, w / h), bw = w / cols, bh = h / rows, p = s.P.image.data, e = s.E.image.data, H = height && read(cols, rows, height); for (let q = 0; q < N; q++) { const k = q * 4, i = q % cols, j = Math.floor(q / cols), on = j < rows; p[k] = cx - w / 2 + (i + 0.5) * bw; p[k + 1] = cy - h / 2 + ((on ? j : rows / 2) + 0.5) * bh; p[k + 2] = -d / 2; p[k + 3] = slope ? slope((i + 0.5) / cols, (j + 0.5) / rows) : 0; e[k] = i / cols; e[k + 1] = j / rows; e[k + 2] = on ? 0 : -1; e[k + 3] = on && H ? H(i, j) : 0; } s.P.needsUpdate = s.E.needsUpdate = true; Object.assign(s, { kind: SHEET, dim: [bw, bh, d], cell: [1 / cols, 1 / rows] }); };
  const slabs = (s, count, w, h, d, height) => { const per = Math.floor(N / count), [cols, rows] = grid(per, w / h), bw = w / cols, bh = h / rows, p = s.P.image.data, e = s.E.image.data; for (let n = 0; n < count; n++) { const H = read(cols, rows, (c, a, b) => height(c, a, b, n)); const lum = (i, j) => H(i, j, 0) * 0.3 + H(i, j, 1) * 0.55 + H(i, j, 2) * 0.15; const edge = (lum(1, 1) + lum(cols - 2, 1) + lum(1, rows - 2) + lum(cols - 2, rows - 2)) / 4; for (let q = 0; q < per; q++) { const k = (n * per + q) * 4, i = q % cols, j = Math.floor(q / cols), on = j < rows; p[k] = -w / 2 + (i + 0.5) * bw; p[k + 1] = -h / 2 + (Math.min(j, rows - 1) + 0.5) * bh; p[k + 2] = -d / 2; e[k] = i / cols; e[k + 1] = j / rows; e[k + 2] = on ? n : -1; e[k + 3] = on ? Math.min(1, Math.abs(lum(i, j) - edge) * 1.5) : 0; } } s.P.needsUpdate = s.E.needsUpdate = true; Object.assign(s, { kind: SLABS, dim: [bw, bh, d], cell: [1 / cols, 1 / rows], count, w, h }); };
  // Letters built out of blocks, a few layers deep
  const word = (s, text, w, h, layers = 5) => {
    const W = 640, Hh = Math.round((W * h) / w), [, c] = canvas(W, Hh), tries = []; c.font = `900 100px ${BIG}`; const parts = text.trim().split(/\s+/);
    for (let n = 1; n <= Math.min(5, parts.length); n++) { const lines = [], target = c.measureText(text).width / n; let l = ''; parts.forEach((q, i) => { const m = l ? `${l} ${q}` : q; if (l && lines.length < n - 1 && c.measureText(m).width > target * 1.18) { lines.push(l); l = q; } else l = m; if (i === parts.length - 1) lines.push(l); }); const wide = Math.max(...lines.map((x) => c.measureText(x).width)); tries.push([Math.min((W * 98) / wide, (Hh * 100) / (lines.length * 92)), lines]); }
    const [size, lines] = tries.sort((a, b) => b[0] - a[0])[0]; c.font = `900 ${size}px ${BIG}`; c.textAlign = 'center'; c.fillStyle = '#fff'; const lead = size * 0.95, top = Hh / 2 - ((lines.length - 1) * lead) / 2 + size * 0.355; lines.forEach((x, i) => c.fillText(x, W / 2, top + i * lead));
    const d = c.getImageData(0, 0, W, Hh).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; const u = w / W, room = Math.min(N, 30000); let step = Math.max(1, Math.sqrt((n * layers) / room) * 1.012), list; const maxStep = 0.13 / u; if (step > maxStep) step = maxStep;
    for (let g = 0; g < 6; g++) { list = []; for (let y = step / 2; y < Hh; y += step) for (let x = step / 2; x < W; x += step) if (d[(Math.floor(Hh - y) * W + Math.floor(x)) * 4 + 3] > 128) list.push([x, y]); if (list.length * layers <= N) break; step *= 1.03; }
    const p = s.P.image.data, e = s.E.image.data, b = step * u, deep = Math.min(b * 1.5, 0.12), m = list.length * layers; for (let q = 0; q < N; q++) { const k = q * 4, a = list[Math.floor((q % m) / layers)] ?? [W / 2, Hh / 2], z = q % layers; p[k] = (a[0] - W / 2) * u; p[k + 1] = (a[1] - Hh / 2) * u; p[k + 2] = (z - (layers - 1) / 2) * deep; p[k + 3] = 0; e[k] = e[k + 1] = 0; e[k + 2] = q < m ? 0 : -1; e[k + 3] = 0; } s.P.needsUpdate = s.E.needsUpdate = true; Object.assign(s, { kind: WORD, dim: [b, b, deep], cell: [1, 1] });
  };
  const flow = (s, VW, VH, wide) => {
    const C = new Float32Array(64 * 14 * 4), xs = wide ? -VW * 0.045 : VW * 0.25, ends = wide ? VW * 0.75 : VW * 0.8, counts = openSource.map((o) => o.pulls.length), trunkY = wide ? [VH * 0.2, -VH * 0.2] : [VH * 0.17, -VH * 0.2]; let id = 0; s.lines = []; const v = new THREE.Vector3();
    counts.forEach((n, r) => { const rad = wide ? 0.34 : 0.2; for (let i = 0; i < n; i++, id++) { const y = s.rowY(id), join = wide ? VW * (0.1 + 0.2 * (i / n)) : VW * (0.33 + 0.1 * (i / n)), c = new THREE.CubicBezierCurve3(new THREE.Vector3(xs, y, 0), new THREE.Vector3(xs + (join - xs) * 0.75, y, 0.7 + (i % 3) * 0.35), new THREE.Vector3(join - VW * 0.02, trunkY[r] + (y - trunkY[r]) * 0.1, 0.9 - (i % 2) * 1.3), new THREE.Vector3(join + VW * 0.14, trunkY[r], 0)); s.lines.push(c); for (let k = 0; k < 64; k++) { c.getPoint(k / 63, v); C.set([v.x, v.y, v.z, wide ? 0.085 : 0.055], (id * 64 + k) * 4); } } const t = 12 + r; for (let k = 0; k < 64; k++) { const f = k / 63, x = (wide ? VW * 0.12 : VW * 0.3) + f * ends; C.set([x, trunkY[r] + Math.sin(f * 4 + r) * 0.16, Math.sin(f * 3) * 0.5, rad * Math.min(1, 0.25 + f * 3)], (t * 64 + k) * 4); } });
    s.curves = new THREE.DataTexture(C, 64, 14, THREE.RGBAFormat, THREE.FloatType); s.curves.needsUpdate = true; const p = s.P.image.data, e = s.E.image.data, R = (n) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };
    for (let q = 0; q < N; q++) { const k = q * 4, t = R(q + 0.3) < 0.5 ? 12 + (R(q + 0.9) < 0.5 ? 0 : 1) : Math.floor(R(q + 0.7) * 12); e.set([R(q), R(q + 0.2) * 6.283, t, Math.sqrt(R(q + 0.5))], k); p[k + 2] = 0; } s.P.needsUpdate = s.E.needsUpdate = true; const b = wide ? 0.062 : 0.045; Object.assign(s, { kind: FLOW, dim: [b, b, b], cell: [1, 1] });
  };

  const one = [new THREE.Vector4(0, 0, 1, 1)], S = {};
  // Printed once: only the poster and the switch depend on the shape of the window
  const art = atlas(2, 2, 768, 1152, PROMPTS.map(([n]) => (c, w, h) => cover(c, img[n], 0, 0, w, h))), ui = atlas(4, 3, 860, 538, PAGES.map(([n]) => (c, w, h) => cover(c, img[`t-${n}`], 0, 0, w, h))), craft = atlas(1, 2, 1440, 900, ['before-rabbit', 'after-rabbit'].map((n) => (c, w, h) => cover(c, img[n], 0, 0, w, h))), cert = atlas(3, 2, 800, 600, [1, 2, 3, 4, 5].map((n) => (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const i = img[`cert${n}`], k = Math.min(w / i.width, h / i.height); c.drawImage(i, (w - i.width * k) / 2, (h - i.height * k) / 2, i.width * k, i.height * k); }));
  const mk = (id, o) => { S[id] = { id, ...base(), atlas: one, show: [0, 0], relief: 0, feel: [0, 0, 0, 0], reach: 0.8, ripple: 0.5, ink: '#fff', side: '#888', ...o }; };
  mk('top', { bg: '#ffc21a', text: '#0b0b0e', side: '#e07a00', relief: 0.42, feel: [0.75, 0, 0, 0], reach: 0.95, ripple: 1.7 });
  mk('work', { bg: '#2b0b3f', text: '#fff', side: '#ff4fd8', atlas: art, show: [0, 1], feel: [0.45, 0, 0, 0], reach: 0.6, ripple: 0.7, kick: 0.75, paint: 1 });
  mk('ui', { bg: '#dfe3ff', text: '#0b0b0e', side: '#2b3bff', atlas: ui, relief: 0.62, feel: [0.16, 0, 0, 0], reach: 0.5, ripple: 0.35, kick: 0.3 });
  mk('local-dive', { bg: '#1f3dff', text: '#fff', side: '#0a1a9c', relief: 0.75, feel: [0.4, 0, 0, 0], reach: 0.7, ripple: 0.9, show: [0, 1] });
  mk('design-craft', { bg: '#0d4a36', text: '#fff', side: '#ffd84a', atlas: craft, show: [0, 1], feel: [0.2, 0, 0, 0], reach: 0.6, ripple: 0.5, kick: 0.3, cut: 1 });
  mk('open-source', { bg: '#0a0c14', text: '#fff', feel: [0.25, 0.5, 0.75, 0], reach: 0.85, ripple: 0.2 });
  mk('about', { bg: '#ff4b2e', text: '#0b0b0e', ink: '#fff6ea', side: '#7d1204', feel: [0, 0, 0, 1], reach: 0.85, ripple: 0.4 });
  mk('certificates', { bg: '#cfeee6', text: '#0b0b0e', side: '#0b6b58', atlas: cert, relief: 0.16, feel: [0.1, 0, 0, 0], reach: 0.5, ripple: 0.3, kick: 0.15, foil: 1 });
  mk('contact', { bg: '#ffc21a', text: '#0b0b0e', ink: '#111116', side: '#ff5a1f', feel: [0, 0, 0, 1], reach: 0.9, ripple: 0.4 });
  const order = Object.values(S);

  const poster = (W, H, wide, top) => (mode) => (c, w, h) => {
    const k = w / W, tone = mode === 'h'; c.save(); c.scale(k, h / H); c.fillStyle = tone ? '#000' : S.top.bg; c.fillRect(0, 0, W, H); c.fillStyle = tone ? '#555' : '#0b0b0e'; c.textBaseline = 'alphabetic';
    const line = (t, y, high, m = 0.03) => { const s = fit(c, t, W * (1 - 2 * m)); c.font = `900 ${s}px ${BIG}`; const cap = s * 0.72; c.save(); c.translate(W * m, y); c.scale(1, high / cap); c.fillText(t, 0, 0); c.restore(); };
    if (wide) { line('SHREYASH', H * 0.42, H * (0.42 - top)); line('MISHRA', H * 0.955, H * 0.36); } else { line('SHREY', H * 0.225, H * 0.135, 0.045); line('ASH', H * 0.385, H * 0.145, 0.045); line('MISHRA', H * 0.915, H * 0.105, 0.045); }
    const ph = wide ? H * 0.965 : Math.min(H * 0.61, (W * 0.98) / (904 / 1400)), pw = ph * (904 / 1400), x = (W - pw) / 2, y = wide ? H * 0.035 : H * 0.8 - ph; if (tone) { const [t, q] = canvas(Math.ceil(pw * k), Math.ceil((ph * h) / H)); q.drawImage(img.me, 0, 0, t.width, t.height); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, t.width, t.height); c.drawImage(t, x, y, pw, ph); } else c.drawImage(img.me, x, y, pw, ph); c.restore();
  };
  const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  const layout = (VW, VH, px) => {
    const wide = VW / VH > 1, A = wide ? { x: VW * 0.2, y: 0, w: VW * 0.53, h: VH * Math.min(0.84, 1 - 140 / px.h) } : { x: 0, y: VH * 0.17, w: VW * 0.9, h: VH * 0.5 }; S.area = A; S.wide = wide;
    const W = wide ? 2048 : Math.round(2048 * (VW / VH)), H = Math.round(W / (VW / VH)), draw = poster(W, H, wide, Math.max(0.12, 58 / px.h)); S.top.atlas.t?.dispose?.(); S.top.atlas = atlas(1, 1, W / (small ? 0.8 : 1), H / (small ? 0.8 : 1), [draw('c')]); sheet(S.top, VW * 1.01, VH * 1.01, 0, 0, 0.7, draw('h'));
    const ah = Math.min(A.h * 1.04, (A.w * 3) / 2); sheet(S.work, (ah * 2) / 3, ah, A.x, A.y, 0.42);
    const uw = wide ? 3.8 : VW * 0.8; slabs(S.ui, 10, uw, uw * 0.625, 0.16, (c, w, h, n) => cover(c, img[`t-${PAGES[n][0]}`], 0, 0, w, h));
    // Local Dive: a wall with one big switch in it, and what the dark shows
    const ph = Math.min(A.h * 0.86, A.w * 1.2), pw = ph * 0.68, cx = 0.5 + A.x / VW, cy = 0.5 - A.y / VH; S.plate = { x: A.x, y: A.y, w: pw, h: ph }; const wallArt = (tone) => (c, w, h) => { const u = w / VW, X = cx * w, Y = cy * h, s = h / VH; c.fillStyle = tone ? '#000' : S['local-dive'].bg; c.fillRect(0, 0, w, h); c.fillStyle = tone ? '#666' : '#eef1ff'; round(c, X - (pw / 2) * u, Y - (ph / 2) * s, pw * u, ph * s, 0.3 * u); c.fillStyle = tone ? '#2a2a2a' : '#8d9be8'; round(c, X - pw * 0.3 * u, Y - ph * 0.345 * s, pw * 0.6 * u, ph * 0.69 * s, 0.14 * u); c.fillStyle = tone ? '#aaa' : '#ffffff'; round(c, X - pw * 0.265 * u, Y - ph * 0.32 * s, pw * 0.53 * u, ph * 0.64 * s, 0.1 * u); if (!tone) { c.fillStyle = '#ff4b2e'; c.beginPath(); c.arc(X, Y - ph * 0.23 * s, 0.075 * u, 0, 7); c.fill(); } };
    const secret = (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.fillStyle = '#0f0'; const T = ['RUNS ON', 'YOUR PC', 'ALWAYS', 'ASKS'], x0 = wide ? 0.415 : 0.05, y0 = wide ? 0.1 : 0.08, lh = (h * (wide ? 0.87 : 0.5)) / T.length; T.forEach((t, i) => { const q = fit(c, t, w * (wide ? 0.535 : 0.9)); c.font = `900 ${q}px ${BIG}`; c.save(); c.translate(w * x0, h * y0 + lh * (i + 0.88)); c.scale(1, (lh * 0.82) / (q * 0.72)); c.fillText(t, 0, 0); c.restore(); }); };
    const aw = wide ? 1600 : 900, D = S['local-dive']; D.atlas.t?.dispose?.(); D.atlas = atlas(1, 2, aw, (aw * VH) / VW, [wallArt(false), secret]); sheet(D, VW * 1.01, VH * 1.01, 0, 0, 0.9, wallArt(true), (u, v) => { const x = (u - 0.5) * VW - A.x, y = (v - 0.5) * VH - A.y; return Math.abs(x) < pw * 0.265 && Math.abs(y) < ph * 0.32 ? y / (ph * 0.32) : 0; });
    const cw = Math.min(A.w * 1.04, A.h * 1.6); S.craft = { w: cw, h: cw * 0.625, x: A.x, y: A.y }; sheet(S['design-craft'], cw, cw * 0.625, A.x, A.y, 0.34);
    S['open-source'].rowY = (i) => { const { top, step, gap } = px.rows; return VH * (0.5 - (top + i * step + (i > 4 ? gap : 0))); }; flow(S['open-source'], VW, VH, wide);
    word(S.about, S.about.spelled ?? 'React', wide ? VW * 0.86 : VW * 0.92, VH * (wide ? 0.42 : 0.3)); S.about.at = [0, VH * (wide ? 0.13 : 0.2)]; S.wordBox = [wide ? VW * 0.86 : VW * 0.92, VH * (wide ? 0.42 : 0.3)];
    const kw = wide ? 2.9 : VW * 0.62; slabs(S.certificates, 5, kw, kw * 0.75, 0.12, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); });
    word(S.contact, S.contact.spelled ?? 'Write to me', VW * 0.92, VH * 0.56); S.contact.at = [0, VH * (wide ? 0.12 : 0.17)]; S.sayBox = [VW * 0.92, VH * 0.56];
  };
  return { S, order, layout, say: (id, text) => { const s = S[id], b = id === 'about' ? S.wordBox : S.sayBox; s.spelled = text; word(s, text, ...b); } };
}

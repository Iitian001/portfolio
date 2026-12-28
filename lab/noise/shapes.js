// Every form the particles can take. A shape fills `n` particles through
// put(x, y, z, colour, size), in units where about 3 fills the screen height.
import { rng } from '../shared/core.js';

const TAU = Math.PI * 2;
const hex = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const EMBER = hex(0xff5a2b), GOLD = hex(0xffb14a), IVORY = hex(0xfff0dc), ICE = hex(0x7fb8ff), ROSE = hex(0xff4f86), TEAL = hex(0x2fd8b4), DEEP = hex(0x2348c8), RED = hex(0xe0301e);

const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pixels = (img, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };

/** The portrait as a relief: light from the pencil drawing, depth by inflating
    the silhouette and rounding the head. */
export async function face(n, r) {
  const [draw, cut] = await Promise.all([loadImage(new URL('../public/sketch-avatar.webp', import.meta.url).href), loadImage(new URL('../public/portrait.webp', import.meta.url).href)]);
  const W = 410, H = 512, lum = pixels(draw, W, H);
  // portrait.webp is the same drawing cropped to rows 40-900 of 1024.
  const cw = W, ch = 430, alpha = pixels(cut, cw, ch), top = 20;
  const mask = new Float32Array(W * H);
  for (let y = 0; y < ch; y++) for (let x = 0; x < W; x++) if (y + top < H) mask[(y + top) * W + x] = alpha[(y * cw + x) * 4 + 3] / 255;
  let soft = mask.slice();
  const R = 9;
  for (let pass = 0; pass < 4; pass++) {
    const next = new Float32Array(W * H);
    for (let y = 0; y < H; y++) { let s = 0; for (let x = -R; x < W; x++) { if (x + R < W) s += soft[y * W + x + R]; if (x - R - 1 >= 0) s -= soft[y * W + x - R - 1]; if (x >= 0) next[y * W + x] = s / (2 * R + 1); } }
    const turn = new Float32Array(W * H);
    for (let x = 0; x < W; x++) { let s = 0; for (let y = -R; y < H; y++) { if (y + R < H) s += next[(y + R) * W + x]; if (y - R - 1 >= 0) s -= next[(y - R - 1) * W + x]; if (y >= 0) turn[y * W + x] = s / (2 * R + 1); } }
    soft = turn;
  }
  const depth = (x, y) => {
    const i = (y | 0) * W + (x | 0), m = Math.max(0, soft[i] - 0.45) / 0.55;
    const d = Math.hypot((x - 186) / 66, (y - 112) / 82);
    return Math.sqrt(m) * 0.5 + (d < 1 ? Math.sqrt(1 - d * d) * 0.5 : 0);
  };
  return (put) => {
    for (let i = 0; i < n; i++) {
      let x, y, l, tries = 0;
      do {
        x = r() * W; y = 28 + r() * 392;
        const k = (y | 0) * W + (x | 0);
        l = mask[k] < 0.6 ? -1 : lum[k * 4] / 236;
      } while ((l < 0 || r() > 0.05 + Math.pow(l, 1.7) * 0.95) && ++tries < 90);
      const z = depth(x, y), nx = (depth(Math.min(W - 1, x + 5), y) - depth(Math.max(0, x - 5), y)) * 3;
      const lit = Math.pow(Math.max(0, l), 1.5);
      // Two lamps: ember from the left, cool from the right, ivory in front.
      const tint = nx > 0 ? mix(IVORY, EMBER, Math.min(1, nx * 1.3)) : mix(IVORY, ICE, Math.min(1, -nx * 1.3));
      const fade = y > 340 ? Math.max(0, 1 - (y - 340) / 80) : 1;
      put((x - 205) / 118, (214 - y) / 118, z - 0.4, tint.map((c) => c * (0.1 + lit * 0.95) * fade), 0.75 + lit * 0.5);
    }
  };
}

export const lotus = (n, r) => (put) => {
  const rings = [[7, 0.32, 1.35, ROSE], [9, 0.78, 1.65, EMBER], [11, 1.22, 1.85, ROSE], [13, 1.5, 1.9, GOLD]];
  for (let i = 0; i < n; i++) {
    if (i % 12 === 0) { // stamens
      const a = r() * TAU, k = Math.sqrt(r()) * 0.26, h = r();
      put(Math.cos(a) * k * (0.5 + h), -0.5 + h * 0.62, Math.sin(a) * k * (0.5 + h), mix(GOLD, IVORY, h), 1.1);
      continue;
    }
    const [count, tilt, len, tint] = rings[(r() * 4) | 0], p = (r() * count) | 0;
    const v = Math.pow(r(), 0.8), edge = r() < 0.35 ? (r() < 0.5 ? -1 : 1) * (0.94 + r() * 0.06) : r() * 2 - 1;
    const wide = Math.sin(Math.PI * Math.pow(v, 0.72)) * 0.36 * (0.8 + len * 0.2);
    const u = edge * wide, bend = tilt * (0.45 + v * 0.75) - v * v * 0.35;
    // Petal in its own plane, cupped, then tilted out and turned round the axis.
    const out = Math.sin(bend) * len * v + 0.08, up = Math.cos(bend) * len * v - 0.55 + (u * u) * 0.9;
    const a = ((p + (tilt > 0.7 ? 0.5 : 0)) / count) * TAU, c = Math.cos(a), s = Math.sin(a);
    const vein = Math.abs(edge) > 0.9 ? 1.25 : 0.45 + 0.35 * Math.abs(Math.sin(edge * 14));
    put(c * out - s * u, up, s * out + c * u, mix(mix(IVORY, tint, 0.35 + v * 0.65), IVORY, v > 0.93 ? 0.5 : 0).map((q) => q * vein), 0.95);
  }
};

/** A curved wall of small interfaces: frames, title bars, text, charts, dials. */
export const windows = (n, r) => {
  const local = rng(7), panels = [];
  for (let row = 0; row < 4; row++) {
    let x = -2.5;
    while (x < 2.4) {
      const w = 0.62 + local() * 0.72, h = 0.72, parts = [];
      const y = (1.5 - row) * 0.86, z = (local() - 0.5) * 0.7, tint = [ICE, TEAL, ROSE, GOLD, EMBER][(local() * 5) | 0];
      const box = (bx, by, bw, bh, c, weight) => parts.push([bx, by, bw, bh, c, weight]);
      for (const [bx, by, bw, bh] of [[0, 0, w, 0.014], [0, h - 0.014, w, 0.014], [0, 0, 0.014, h], [w - 0.014, 0, 0.014, h]]) box(bx, by, bw, bh, tint, 3);
      box(0, 0.1, w, 0.008, tint, 1);
      for (let d = 0; d < 3; d++) box(0.05 + d * 0.06, 0.04, 0.03, 0.03, IVORY, 0.5);
      const kind = (local() * 4) | 0;
      if (kind === 0) for (let b = 0; b < 7; b++) { const bh = 0.08 + local() * 0.36; box(0.08 + (b * (w - 0.16)) / 7, 0.62 - bh, (w - 0.2) / 10, bh, mix(tint, IVORY, b / 9), 1.6); }
      if (kind === 1) for (let b = 0; b < 5; b++) box(0.08, 0.18 + b * 0.09, (w - 0.16) * (0.4 + local() * 0.6), 0.03, IVORY, 1);
      if (kind === 2) parts.push(['ring', w / 2, 0.39, 0.19, tint, 5], ['ring', w / 2, 0.39, 0.12, IVORY, 2]);
      if (kind === 3) { box(0.07, 0.17, w - 0.14, 0.28, tint, 4); box(0.07, 0.52, (w - 0.14) * 0.6, 0.03, IVORY, 1); box(0.07, 0.59, (w - 0.14) * 0.35, 0.03, IVORY, 0.7); }
      panels.push({ x, y, z, parts, total: parts.reduce((s, p) => s + p[5], 0) });
      x += w + 0.13;
    }
  }
  return (put) => {
    for (let i = 0; i < n; i++) {
      const p = panels[(r() * panels.length) | 0];
      let k = r() * p.total, part = p.parts[0];
      for (part of p.parts) if ((k -= part[5]) <= 0) break;
      let px, py;
      if (part[0] === 'ring') { const a = r() * TAU, q = part[3] - r() * 0.02; px = part[1] + Math.cos(a) * q; py = part[2] + Math.sin(a) * q; }
      else { px = part[0] + r() * part[2]; py = part[1] + r() * part[3]; }
      const a = (p.x + px) / 2.5, R = 2.5 + p.z;
      put(Math.sin(a) * R, p.y - py + 0.35, Math.cos(a) * R - 2.1, part[4].map((c) => c * 0.8), 0.8);
    }
  };
};

export const diver = (n, r) => (put) => {
  const arrow = [[-0.2, 0.34], [0.36, -0.12], [0.1, -0.15], [0.25, -0.44], [0.11, -0.5], [-0.03, -0.21], [-0.2, -0.36]];
  const inside = (x, y) => { let c = false; for (let i = 0, j = arrow.length - 1; i < arrow.length; j = i++) if (arrow[i][1] > y !== arrow[j][1] > y && x < ((arrow[j][0] - arrow[i][0]) * (y - arrow[i][1])) / (arrow[j][1] - arrow[i][1]) + arrow[i][0]) c = !c; return c; };
  const shade = (nx, ny, nz) => 0.16 + 0.9 * Math.max(0, nx * -0.5 + ny * 0.62 + nz * 0.6) ** 2;
  const torus = (cx, cy, cz, R, t, axis) => { const a = r() * TAU, b = r() * TAU, q = R + Math.cos(b) * t, x = Math.cos(a) * q, y = Math.sin(a) * q, z = Math.sin(b) * t; const l = 0.45 + 0.6 * Math.max(0, Math.sin(a) * 0.7 - Math.cos(a) * 0.4); const c = mix(GOLD, IVORY, 0.25).map((v) => v * l); if (axis === 'y') put(cx + x, cy + z, cz + y, c, 0.9); else if (axis === 'x') put(cx + z, cy + y, cz + x, c, 0.9); else put(cx + x, cy + y, cz + z, c, 0.9); };
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.34) { // the dome, with a hole for the front glass
      let x, y, z; do { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); x = s * Math.cos(a); y = u; z = s * Math.sin(a); } while ((z > 0 && x * x + (y - 0.05) ** 2 < 0.36) || y < -0.82);
      put(x * 1.12, y * 1.12 + 0.2, z * 1.12, mix(EMBER, GOLD, 0.65).map((c) => c * shade(x, y, z)), 0.85);
    } else if (k < 0.47) torus(0, 0.25, 0.92, 0.7, 0.085, 'z');
    else if (k < 0.52) torus(-1.1, 0.25, 0, 0.36, 0.06, 'x');
    else if (k < 0.57) torus(1.1, 0.25, 0, 0.36, 0.06, 'x');
    else if (k < 0.64) torus(0, -0.78, 0, 0.82, 0.075, 'y');
    else if (k < 0.75) { const a = r() * TAU, h = r(), q = 0.85 + h * 0.75; put(Math.cos(a) * q, -0.82 - h * 0.52, Math.sin(a) * q * 0.72, mix(EMBER, GOLD, 0.5).map((c) => c * (0.2 + 0.6 * Math.max(0, Math.sin(a + 0.6)) + (h > 0.95 ? 0.5 : 0))), 0.85); }
    else if (k < 0.82) { let x, y; do { x = r() * 0.8 - 0.35; y = r() - 0.55; } while (!inside(x, y)); put(x * 0.95 - 0.03, y * 0.95 + 0.3, 0.92, IVORY, 1.1); }
    else if (k < 0.85) { const a = r() * TAU, q = Math.sqrt(r()) * 0.66; put(Math.cos(a) * q, Math.sin(a) * q + 0.25, 0.8, DEEP.map((c) => c * 0.7), 1); }
    else if (k < 0.93) { const b = (r() * 26) | 0, l = rng(b * 97 + 3), a = r() * TAU, R = 0.03 + l() * 0.1; put(-1.5 + l() * 3.4 + Math.cos(a) * R, 0.6 + l() * 1.7 + Math.sin(a) * R, (l() - 0.5) * 1.6, mix(ICE, IVORY, 0.4), 0.8); }
    else { const x = (r() - 0.5) * 8, z = (r() - 0.5) * 4; put(x, 1.95 + Math.sin(x * 2.1 + z * 1.7) * 0.08 + Math.sin(x * 4.6 - z * 3) * 0.05, z, mix(DEEP, ICE, r() ** 3).map((c) => c * 0.8), 0.8); }
  }
};

export const pencil = (n, r) => (put) => {
  // The pencil stands on the end of the golden spiral it has just drawn.
  const tip = [0.72, -0.62, 0.1], dir = [0.44, 0.86, -0.24];
  const side = [0.89, -0.455, 0], fwd = [dir[1] * side[2] - dir[2] * side[1], dir[2] * side[0] - dir[0] * side[2], dir[0] * side[1] - dir[1] * side[0]];
  const at = (h, a, q) => [0, 1, 2].map((k) => tip[k] + dir[k] * h + side[k] * Math.cos(a) * q + fwd[k] * Math.sin(a) * q);
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.62) {
      const h = r() * 3.05, face6 = (r() * 6) | 0, f = r(), a0 = (face6 / 6) * TAU, a1 = ((face6 + 1) / 6) * TAU;
      let q = 0.235, c, x = Math.cos(a0) * (1 - f) + Math.cos(a1) * f, y = Math.sin(a0) * (1 - f) + Math.sin(a1) * f;
      const light = [1.05, 0.7, 0.3, 0.16, 0.3, 0.75][face6];
      if (h < 0.16) { q *= h / 0.62; c = mix(ICE, IVORY, 0.3); }
      else if (h < 0.62) { q *= h / 0.62; c = mix(GOLD, IVORY, 0.7).map((v) => v * 0.9); }
      else if (h > 2.82) c = ROSE; else if (h > 2.6) c = IVORY.map((v) => v * (Math.sin(h * 90) > 0 ? 1 : 0.4)); else c = EMBER;
      const e = f < 0.05 || f > 0.95 ? 1.5 : 1, a = Math.atan2(y, x), m = Math.hypot(x, y);
      const [px, py, pz] = at(h, a, q * m);
      put(px, py, pz, c.map((v) => v * light * e), 0.9);
    } else if (k < 0.9) {
      const t = Math.pow(r(), 0.55) * 4.4 * Math.PI, q = 0.022 * Math.exp(0.3063 * t) * 0.92, end = 0.022 * Math.exp(0.3063 * 4.4 * Math.PI) * 0.92, a = t - 4.4 * Math.PI - 0.5;
      const cx = tip[0] - Math.cos(-0.5) * end, cy = tip[1] - Math.sin(-0.5) * end * 0.8, w = (r() - 0.5) * 0.028;
      put(cx + Math.cos(a) * (q + w), cy + Math.sin(a) * (q + w) * 0.8, (r() - 0.5) * 0.02, mix(GOLD, IVORY, r()), 0.95);
    } else { const g = 0.4, v = r() < 0.5, x = (r() - 0.5) * 6.4, y = (r() - 0.5) * 3.4; put(v ? Math.round(x / g) * g : x, v ? y : Math.round(y / g) * g, -0.35, DEEP.map((c) => c * 0.6), 0.6); }
  }
};

/** Twelve streams into two cores. The shader moves these, so the "position" is
    (stream, phase, spread, angle) instead of a place. */
export const merge = (n, r) => (put) => {
  for (let i = 0; i < n; i++) {
    const core = r() < 0.4, s = (r() * 12) | 0, blue = s < 5;
    const tint = blue ? mix(DEEP, ICE, 0.35 + r() * 0.65) : mix(RED, GOLD, r() * 0.75);
    put(core ? (blue ? 20 : 21) : s, r(), core ? Math.cbrt(r()) : Math.sqrt(-2 * Math.log(r() + 1e-6)) * 0.05, mix(tint, IVORY, core && r() < 0.25 ? 0.7 : 0.05).map((c) => c * (core ? 0.55 : 0.9)), 0.95, r() * TAU);
  }
};

export const galaxy = (n, r) => (put) => {
  for (let i = 0; i < n; i++) {
    const q = 0.95 + Math.pow(r(), 1.9) * 3.4, t = (q - 0.95) / 3.4;
    const c = t < 0.2 ? mix(IVORY, GOLD, t / 0.2) : t < 0.55 ? mix(GOLD, EMBER, (t - 0.2) / 0.35) : mix(EMBER, DEEP, (t - 0.55) / 0.45);
    put(q, r() * TAU, (r() + r() - 1) * (0.03 + t * 0.12), c.map((v) => v * (1.1 - t * 0.75)), 0.9);
  }
};

export const noise = (n, r) => (put) => {
  const tints = [EMBER, ICE, ROSE, TEAL, IVORY, GOLD];
  for (let i = 0; i < n; i++) put((r() - 0.5) * 10, (r() - 0.5) * 5.6, (r() - 0.5) * 3, tints[(r() * 6) | 0].map((c) => c * (0.25 + r() * 0.6)), 1);
};

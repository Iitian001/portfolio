import { $, Row, greedy, lerp, reduced } from './lettering.js';

// Contact: what you type becomes the poster, and the poster is the message.
const lines = (text, W, H) => {
  const words = text.split(' ').filter(Boolean), len = (s) => [...s].reduce((a, c) => a + (c === ' ' ? 0.35 : 1), 0); let best = null;
  for (let n = 1; n <= 10; n++) {
    let lo = Math.max(...words.map(len)), hi = len(text) + 1, pack = null; const fill = (max) => { const r = []; let at = ''; for (const w of words) { const s = at ? `${at} ${w}` : w; if (at && len(s) > max) { r.push(at); at = w; } else at = s; } r.push(at); return r; };
    for (let q = 0; q < 14; q++) { const mid = (lo + hi) / 2, r = fill(mid); if (r.length <= n) { hi = mid; pack = r; } else lo = mid; }
    pack ??= fill(hi); const off = Math.abs(Math.log(W / Math.max(...pack.map(len)) / (H / pack.length) / 0.62)); if (!best || off < best.off - 0.001) best = { off, pack };
  }
  return best.pack;
};
export const buildSay = (root, email) => {
  const box = $('.say', root), text = $('textarea', root), send = $('.send', root), caret = $('.caret', root), pool = []; let rows = [], shown = null, ys = [];
  const words = () => text.value.replace(/\s+/g, ' ').trimStart(), layout = () => { const t = words().trim().toUpperCase() || 'WRITE TO ME', r = lines(t, box.clientWidth, box.clientHeight); while (pool.length < r.length) { const e = document.createElement('div'); e.className = 'row'; box.append(e); pool.push(new Row(e, '')); } pool.forEach((o, i) => { o.write(r[i] ?? ''); o.el.hidden = i >= r.length; }); rows = pool.slice(0, r.length); shown = t; ys = rows.map((_, i) => ys[i] ?? [box.clientHeight, 0]); };
  const sync = () => { layout(); const m = text.value.trim(); send.classList.toggle('on', !!m); send.href = `mailto:${email}?subject=${encodeURIComponent('Hello from your website')}&body=${encodeURIComponent(m)}`; };
  text.addEventListener('input', sync); send.addEventListener('click', (e) => { if (!text.value.trim()) { e.preventDefault(); text.focus({ preventScroll: true }); } }); sync();
  return {
    measure: () => { rows.forEach((r) => r.measure()); shown = null; sync(); },
    draw(come, time, dt) {
      if (shown === null) layout(); const W = box.clientWidth, H = box.clientHeight, o = box.getBoundingClientRect(), n = rows.length, gap = Math.min(12, H * 0.02), h = (H - gap * (n - 1)) / n, k = reduced ? 1 : 1 - Math.exp(-dt * 12), open = 0.12 + 0.88 * come;
      rows.forEach((r, i) => { ys[i] = [lerp(ys[i][0], i * (h + gap), k), lerp(ys[i][1], h, k)]; r.set(0, ys[i][0] * open, W, Math.max(2, ys[i][1] * open * (/[,;]/.test(r.text) && i < n - 1 ? 0.85 : 1)), greedy(r, o.top + ys[i][0], h, i, time), dt); });
      const r = rows.at(-1), x = Math.min(W - 4, (r.end.at(-1) ?? 0)), typing = document.activeElement === text; caret.style.transform = `translate(${x.toFixed(1)}px,${(ys[n - 1][0] * open).toFixed(1)}px) scaleY(${(ys[n - 1][1] * open).toFixed(1)})`; caret.style.opacity = reduced || Math.sin(time * (typing ? 7 : 4.5)) > -0.1 ? 1 : 0;
    },
  };
};

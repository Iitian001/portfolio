import { $, $$, Row, clamp, font, greedy, lerp, mouse, phone, ramp, reduced, solve, three, widthAt } from './lettering.js';

// Skills: every one fills the full width, and a lens opens the row you are on.
export const buildLens = (root, groups, skills) => {
  const TINT = { red: ['#ff3b14', '#fff'], blue: ['#0a0a0b', '#ff3b14'], pink: ['#ffb3d4', '#0a0a0b'], green: ['#1f2fff', '#fff'] };
  root.innerHTML = `<div class="stage"><h2 class="sr">Skills</h2><div class="tints" aria-hidden="true">${groups.map((g) => `<div style="background:${TINT[g.color][0]};color:${TINT[g.color][1]}"><b>${g.name}</b></div>`).join('')}</div><ul class="lens">${skills.map((k) => `<li style="color:${TINT[k.color][1]}"><b class="sr">${k.name}</b><span aria-hidden="true">${k.name.toUpperCase()}</span></li>`).join('')}</ul></div>`;
  const tints = $$('.tints div', root), rows = $$('.lens span', root), n = rows.length, first = groups.map((g) => skills.findIndex((k) => k.color === g.color)), stage = root.firstElementChild; let pos = 0, held = 0;
  return {
    tone: () => TINT[skills[0].color][1], ground: () => TINT[skills[0].color][0],
    draw(p, time, dt) {
      const W = innerWidth, H = stage.clientHeight, small = phone(), side = small ? 0 : Math.max(150, W * 0.155), pad = Math.min(40, Math.max(16, W * 0.024)), w = W - side - pad * (small ? 2 : 1);
      // The pointer takes the lens while it is moving, then scrolling has it back
      held = lerp(held, !small && time - mouse.at < 1.6 && root.getBoundingClientRect().top <= 1 ? 1 : 0, 1 - Math.exp(-dt * 5)); const want = lerp(p * (n - 1), clamp(mouse.y / H) * (n - 1), held); pos = reduced ? Math.round(want) : lerp(pos, want, 1 - Math.exp(-dt * 11));
      const tall = rows.map((_, i) => Math.exp(-((Math.abs(i - pos) / (small ? 1.8 : 0.86)) ** 2)) + 0.2 * Math.exp(-((Math.abs(i - pos) / (small ? 5 : 2.4)) ** 2))), sum = tall.reduce((a, b) => a + b, 0), base = small ? 13 : H * 0.0165, free = H - base * n, ys = []; let y = 0;
      rows.forEach((e, i) => {
        const h = base + (tall[i] / sum) * free, m = Math.min(h * 0.14, 16), cap = h - m * 2, fs = cap / font.CAP, axis = three(e.textContent), em = w / fs, wd = solve(axis, em); ys[i] = y;
        e.style.fontSize = `${fs.toFixed(1)}px`; e.style.fontVariationSettings = `"wdth" ${wd.toFixed(1)},"wght" 900`; e.style.transform = `translate(${(side || pad).toFixed(1)}px,${(y + m - font.TOP * fs).toFixed(1)}px) scaleX(${(em / widthAt(axis, wd)).toFixed(4)})`; y += h;
      });
      tints.forEach((e, i) => { const a = ys[first[i]], b = ys[first[i + 1]] ?? H; e.style.transform = `translateY(${a.toFixed(1)}px)`; e.style.height = `${(b - a + 1).toFixed(1)}px`; e.firstChild.style.opacity = ramp(small ? 60 : 70, small ? 110 : 130, b - a); });
    },
  };
};

// Certificates: each one swings up in front of the last and stays readable.
export const buildDeck = (root, list, pic) => {
  root.innerHTML = `<div class="stage"><h2>Certificates</h2><div class="deck">${list.map((c, i) => `<div class="cert"><img src="${pic(`cert${i + 1}`)}" alt="${c.title} certificate, ${c.issuer}" width="${c.width}" height="${c.height}"><i></i></div>`).join('')}</div><ul class="titles">${list.map((c) => `<li><div><h3>${c.title}</h3><p>${c.issuer}${c.url ? ` <a class="btn" href="${c.url}" target="_blank" rel="noreferrer">Check it at ${c.issuer}</a>` : ''}</p></div></li>`).join('')}</ul></div>`;
  const cards = $$('.cert', root), titles = $$('.titles li', root), stage = root.firstElementChild, n = list.length;
  return {
    draw(p) {
      const H = stage.clientHeight, at = p * (n - 1), i = Math.min(n - 2, Math.floor(at)), pos = i + (reduced ? Math.round(at - i) : ramp(0.18, 0.86, at - i)), rx = -mouse.sy * 9, ry = mouse.sx * 14;
      cards.forEach((c, k) => {
        const d = k - pos, up = clamp(d), back = Math.max(0, -d), shown = d < 1 && back < 3.6; c.style.visibility = shown ? 'visible' : 'hidden'; if (!shown) return;
        c.style.transform = d > 0 ? `translate3d(${(up * 6).toFixed(2)}%,${(up * H * 0.95).toFixed(1)}px,${(Math.sin(up * Math.PI) * 220).toFixed(1)}px) rotateX(${(rx - up * 74).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${(up * 9).toFixed(2)}deg)` : `translate3d(${(back * -1.5).toFixed(2)}%,${(-back * H * 0.075).toFixed(1)}px,${(-back * 210).toFixed(1)}px) rotateX(${(rx - back * 3).toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        c.style.setProperty('--shade', (1 - 0.62 ** back).toFixed(3)); c.style.setProperty('--sheen', `${(lerp(-60, 160, 0.5 + mouse.sx + up * 0.8)).toFixed(1)}%`);
      });
      titles.forEach((e, k) => { const d = k - pos, on = Math.abs(d) < 0.62; e.style.visibility = on ? 'visible' : 'hidden'; e.firstChild.style.transform = `translateY(${(clamp(d * 1.75, -1.1, 1.1) * 100).toFixed(1)}%)`; });
    },
  };
};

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

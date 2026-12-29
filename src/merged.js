// Twelve merged pull requests, each acting out what it changed.
// Every scene draws from p (0..1, scroll), t (seconds) and its box in em.
const mk = (parent, cls = '', html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; parent.append(e); return e; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ramp = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const back = (a, b, v) => { const k = clamp((v - a) / (b - a)) - 1; return 1 + 2.2 * k * k * k + 1.2 * k * k; };
const box = (e, x, y, w, h, more = '') => { e.style.transform = `translate(${x.toFixed(3)}em,${y.toFixed(3)}em) ${more}`; e.style.width = `${w.toFixed(3)}em`; if (h !== undefined) e.style.height = `${h.toFixed(3)}em`; };
const show = (e, v) => { e.style.opacity = v.toFixed(3); e.style.visibility = v > 0.004 ? 'visible' : 'hidden'; };

const scenes = {
  // One joined string becomes one output per row.
  16573(root) {
    const rows = ['mug,4', 'lamp,2', 'desk,1', 'chair,6'].map((r) => [mk(root, 'slab big', `<span>${r}</span><i>\\n</i>`), r]);
    const outs = rows.map((_, i) => mk(root, 'tag', `Output ${i + 1}`));
    return (p, t, W, H, small) => {
      const cut = ramp(0.2, 0.38, p), n = rows.length, piece = W / n, h0 = small ? 3 : 5, gap = 0.5, h = Math.min(small ? 3.6 : 3.2, (H - gap * (n - 1)) / n), top = (H - (h + gap) * n + gap) / 2;
      rows.forEach(([e], i) => {
        const go = back(0.34 + i * 0.07, 0.62 + i * 0.07, p), x0 = i * piece + (i - 1.5) * cut * 0.5;
        box(e, lerp(x0, 0, go), lerp((H - h0) / 2, top + i * (h + gap), go), lerp(piece + 0.02, small ? W : W * 0.72, clamp(go)), lerp(h0, h, go));
        e.style.borderRadius = `${0.35 * cut}em`; e.lastChild.style.opacity = 1 - ramp(0.2, 0.3, p);
        const o = ramp(0.6 + i * 0.07, 0.7 + i * 0.07, p); show(outs[i], o); box(outs[i], small ? W - 7 : W * 0.72 + 1.2 + (1 - o) * 2, top + i * (h + gap) + h / 2 - 0.8, 6.5); outs[i].classList.toggle('on-slab', small);
      });
    };
  },
  // The name the run step returns the ID under now works in the lookup.
  17263(root) {
    const a = mk(root, 'slab card', '<b>Run step returns</b><code>sub_autopilot_session_id</code>'), b = mk(root, 'line card', '<b>Look up a result</b><code>sub_session_id</code>');
    const slot = mk(root, 'slot'), chip = mk(root, 'chip', '<u>7f3c&#8209;a91e</u>'), res = mk(root, 'hi res', '<u>Result found</u>');
    return (p, t, W, H, small) => {
      const w = small ? W : W * 0.46, h = small ? H * 0.42 : Math.min(H, 13), y = small ? 0 : (H - h) / 2, bx = small ? 0 : W - w, by = small ? H - h : y, cw = w - 2.4, ch = small ? 2.9 : 4.2, inY = h - ch - 1.2;
      box(a, 0, y, w, h); box(b, bx, by, w, h); box(slot, bx + 1.2, by + inY, cw, ch);
      const go = ramp(0.16, 0.5, p), hop = Math.sin(go * Math.PI);
      box(chip, lerp(1.2, bx + 1.2, go), lerp(y + inY, by + inY, go) - hop * (small ? 0 : 3.4), cw, ch, `rotate(${(hop * -5).toFixed(2)}deg) scale(${(1 + hop * 0.06).toFixed(3)})`);
      const r = ramp(0.58, 0.74, p); show(res, r > 0 ? 1 : 0); box(res, bx, by, w, h); res.style.clipPath = `inset(${((1 - r) * 100).toFixed(1)}% 0 0 0 round .5em)`;
    };
  },
  // Rejecting an older version leaves the live one alone.
  16881(root) {
    const v = [1, 2, 3].map((n) => mk(root, 'slab ver', `<u>v${n}</u>`)), live = mk(root, 'hi pill', '<u>Live</u>'), no = mk(root, 'pill ink', '<u>Rejected</u>');
    return (p, t, W, H, small) => {
      const gap = small ? 0.6 : 1.2, w = (W - gap * 2) / 3, h = Math.min(H - 2, small ? 12 : 12.5), y = (H - h) / 2 + 0.6, hit = ramp(0.3, 0.42, p), fall = ramp(0.44, 0.66, p), shake = Math.sin(clamp((p - 0.46) / 0.24) * Math.PI * 6) * (1 - ramp(0.46, 0.72, p));
      v.forEach((e, i) => { const bad = i === 1; box(e, i * (w + gap), y + (bad ? fall * 0.7 : 0), w, h, bad ? `rotate(${(fall * -5).toFixed(2)}deg)` : ''); e.style.opacity = bad ? 1 - fall * 0.65 : i === 0 ? 0.65 : 1; });
      const pw = small ? 5.4 : 8, ph = small ? 2 : 2.9;
      box(live, 2 * (w + gap) + w / 2 - pw / 2 + shake * 0.5, y - ph / 2, pw, ph); box(no, w + gap + w / 2 - pw / 2, y + h / 2 - ph / 2 + fall * 0.7, pw, ph, `rotate(${(-9 - (1 - hit) * 20).toFixed(1)}deg) scale(${(2.4 - hit * 1.4).toFixed(3)})`); show(no, hit);
    };
  },
  // Parallel Search joins the provider it belongs to.
  16572(root) {
    const g = mk(root, 'slab card', '<b>Parallel</b>'), one = mk(root, 'row-in', '<u>Native provider</u>'), key = mk(root, 'row-in key', '<u>One API key</u>'), loose = mk(root, 'chip', '<u>Parallel Search</u>'), was = mk(root, 'line card', '<b>On its own</b>');
    return (p, t, W, H, small) => {
      const w = small ? W : W * 0.56, go = ramp(0.2, 0.52, p), rh = small ? 2.7 : 3.2, grow = ramp(0.36, 0.56, p), kk = ramp(0.6, 0.74, p), full = small ? Math.min(H, 14) : Math.min(H, 14.4), h = lerp(full - rh - 0.5, full, grow), y = small ? 0 : (H - full) / 2, head = full - rh * 3 - 0.5 * 3 - 0.7;
      box(g, 0, y, w, h); box(one, 1, y + head, w - 2, rh); const tail = y + head + rh + 0.5;
      box(key, 1, tail + (rh + 0.5) * grow, w - 2, rh); key.style.setProperty('--k', kk.toFixed(3));
      const lw = small ? W : W * 0.38, lh = small ? rh + 3 : rh + 4.2, lx = W - lw, ly = small ? H - lh : (H - lh) / 2; box(was, lx, ly, lw, lh); was.style.opacity = 1 - ramp(0.4, 0.55, p) * 0.75;
      box(loose, lerp(lx + 1, 1, go), lerp(ly + lh - rh - 1, tail, go) - (small ? 0 : Math.sin(go * Math.PI) * 2.2), lerp(lw - 2, w - 2, go), rh, `rotate(${(Math.sin(go * Math.PI) * 4).toFixed(2)}deg)`);
    };
  },
  // Sorting the Library by when an agent last ran.
  13666(root) {
    const list = [['Invoice reader', '3 days ago', 3], ['Lead finder', '5 minutes ago', 0], ['Trip planner', 'Never run', 4], ['Daily brief', '1 hour ago', 1], ['Price watch', 'Yesterday', 2]];
    const rows = list.map(([n, w]) => mk(root, 'slab agent', `<span>${n}</span><small>${w}</small>`)), sort = mk(root, 'hi pill sort', '<u>Most Recently Ran</u>');
    return (p, t, W, H, small) => {
      const press = ramp(0.14, 0.24, p), sh = small ? 2.4 : 2.6, gap = 0.4, h = Math.min(small ? 3.2 : 3, (H - sh - 0.9) / 5 - gap), y0 = sh + 0.9;
      box(sort, small ? 0 : W - 17, 0, small ? W : 17, sh, `scale(${(1 - Math.sin(press * Math.PI) * 0.07).toFixed(3)})`); show(sort, ramp(0.02, 0.12, p));
      rows.forEach((e, i) => { const go = ramp(0.26 + i * 0.05, 0.56 + i * 0.05, p), pos = lerp(i, list[i][2], go), lift = Math.sin(go * Math.PI) * (list[i][2] < i ? 1 : -1); box(e, lift * (small ? 0.6 : 1.6), y0 + pos * (h + gap), W, h); e.style.zIndex = lift > 0.01 ? 2 : 1; e.classList.toggle('first', list[i][2] === 0 && go > 0.9); });
    };
  },
  // A recorded voice turn goes in, a spoken reply and a transcript come out.
  391(root) {
    const N = 56, mkw = (c) => { const w = mk(root, `wave ${c}`); for (let i = 0; i < N; i++) mk(w); return [w, [...w.children]]; };
    const [a, ab] = mkw('you'), [b, bb] = mkw('reply'), la = mk(root, 'say-it', '<b>You</b><span></span>'), lb = mk(root, 'say-it right', '<b>PersonaPlex</b><span></span>'), qa = 'What did I miss today?', qb = 'Two merges and one review.';
    const amp = (i, s) => 0.16 + 0.84 * Math.abs(Math.sin(i * 0.41 + s) * Math.sin(i * 0.13 + s * 2.1)) * (0.7 + 0.3 * Math.sin(i * 1.7 + s));
    return (p, t, W, H, small) => {
      const lh = small ? 3.6 : 3, wh = (H - lh * 2 - 1.2) / 2;
      box(la, 0, 0, W, lh); box(a, 0, lh, W, wh); box(lb, 0, lh + wh + 1.2, W, lh); box(b, 0, lh * 2 + wh + 1.2, W, wh);
      const ga = clamp((p - 0.04) / 0.36), gb = clamp((p - 0.48) / 0.38);
      ab.forEach((e, i) => { const on = i / N < ga; e.style.transform = `scaleY(${(on ? amp(i, 0.4) * (0.86 + 0.14 * Math.sin(t * 7 + i)) : 0.03).toFixed(3)})`; });
      bb.forEach((e, i) => { const on = i / N < gb; e.style.transform = `scaleY(${(on ? amp(i, 2.2) * (0.86 + 0.14 * Math.sin(t * 7 - i)) : 0.03).toFixed(3)})`; });
      la.lastChild.textContent = qa.slice(0, Math.round(ga * qa.length)); lb.lastChild.textContent = qb.slice(0, Math.round(gb * qb.length));
    };
  },
  // An install only goes ahead when its checksum matches the pinned one.
  371(root) {
    const sum = '9f2c41d7e08b', hex = '0123456789abcdef', la = mk(root, 'cap2', 'Pinned checksum'), lb = mk(root, 'cap2', 'Downloaded file');
    const A = [...sum].map((c) => mk(root, 'cell line', `<u>${c}</u>`)), B = [...sum].map(() => mk(root, 'cell slab', '<u></u>')), ok = mk(root, 'hi res', '<u>Verified. Installed.</u>');
    return (p, t, W, H, small) => {
      const n = small ? 6 : 12, gap = small ? 0.35 : 0.5, w = (W - gap * (n - 1)) / n, h = Math.min((H - 5.4) / 2, w * 1.7), y1 = 1.9, y2 = y1 + h + 3.4;
      box(la, 0, 0, W); box(lb, 0, y1 + h + 1.5, W);
      A.forEach((e, i) => { e.hidden = i >= n; box(e, i * (w + gap), y1, w, h); });
      B.forEach((e, i) => { e.hidden = i >= n; const lock = p > 0.12 + (i / n) * 0.44; const c = lock ? sum[i] : hex[(Math.floor(t * 17) * 7 + i * 5) % 16]; if (e.textContent !== c) e.firstChild.textContent = c; e.classList.toggle('lock', lock); box(e, i * (w + gap), y2, w, h); });
      const r = ramp(0.66, 0.8, p); show(ok, r > 0 ? 1 : 0); B.forEach((e) => { e.style.visibility = r > 0.995 ? 'hidden' : ''; }); box(ok, 0, y2, W, h); ok.style.clipPath = `inset(0 ${((1 - r) * 100).toFixed(1)}% 0 0 round .35em)`;
    };
  },
  // The Tesla V100 gets a vLLM fork of its own, in an environment of its own.
  378(root) {
    const a = mk(root, 'line card', '<b>vLLM</b>'), b = mk(root, 'slab card', '<b>1Cat-vLLM</b>'), v = mk(root, 'v100', '<span>V100</span><span>V100</span>'), n = mk(root, 'cap2 inv', 'Its own environment');
    return (p, t, W, H, small) => {
      const go = ramp(0.08, 0.34, p), aw = small ? W : lerp(W, W * 0.24, go), h = small ? H : Math.min(H, 15), y = (H - h) / 2, ah = small ? lerp(h, 3.6, go) : h; box(a, 0, y, aw, ah);
      const bx = small ? 0 : W * 0.24 + 1, by = small ? y + 4.2 : y, bw = W - bx, bh = small ? h - 4.2 : h; box(b, bx, by, bw, bh); b.style.clipPath = small ? `inset(${((1 - go) * 100).toFixed(1)}% 0 0 0 round .5em)` : `inset(0 0 0 ${((1 - go) * 100).toFixed(1)}% round .5em)`;
      const fs = Math.min((bw - 2.4) / 2.75, bh * 0.76); v.style.fontSize = `${fs}em`; v.style.transform = `translate(${((bx + 1.1) / fs).toFixed(3)}em,${((by + bh - 1.2) / fs - 0.84).toFixed(3)}em)`; show(v, ramp(0.26, 0.36, p));
      const f = ramp(0.38, 0.78, p); v.lastChild.style.clipPath = `inset(${(88 - f * 80).toFixed(1)}% -5% -10% -5%)`; box(n, bx + bw - 14, by + 1.35, 12.8); show(n, small ? 0 : ramp(0.6, 0.72, p));
    };
  },
  // Copy a chat up to one message into a new one.
  337(root) {
    const msgs = ['Plan a weekend trip', 'Jaipur, two days, by train', 'Now make it cheaper', 'Here is a hostel plan', 'Book the first one'], A = msgs.map((m, i) => mk(root, `slab msg ${i % 2 ? 'r' : ''}`, m)), B = msgs.slice(0, 3).map((m, i) => mk(root, `slab msg hi2 ${i % 2 ? 'r' : ''}`, m)), fresh = mk(root, 'line msg r', 'What about by bus?'), l1 = mk(root, 'cap2', 'Original'), l2 = mk(root, 'cap2', 'New chat');
    return (p, t, W, H, small) => {
      const go = ramp(0.2, 0.52, p), cw = small ? W * 0.485 : W * 0.44, gap = 0.45, h = Math.min(small ? 3.5 : 2.6, (H - 2) / 5 - gap), x0 = lerp((W - cw) / 2, 0, go), mw = cw * (small ? 0.9 : 0.78);
      const at = (i, x) => [x + (i % 2 ? cw - mw : 0), 2 + i * (h + gap)];
      A.forEach((e, i) => box(e, ...at(i, x0), mw, h)); box(l1, x0, 0, cw); show(l1, go);
      B.forEach((e, i) => { const g = ramp(0.2 + i * 0.03, 0.5 + i * 0.03, p); box(e, ...at(i, lerp(x0, W - cw, g)), mw, h, `rotate(${(Math.sin(g * Math.PI) * 3).toFixed(2)}deg)`); show(e, g > 0.01 ? 1 : 0); });
      box(l2, W - cw, 0, cw); show(l2, ramp(0.44, 0.56, p)); const f = back(0.62, 0.76, p); box(fresh, ...at(3, W - cw), mw, h, `scale(${Math.max(0, f).toFixed(3)})`); show(fresh, ramp(0.62, 0.68, p));
    };
  },
  // Build jobs are capped to what the memory can hold.
  336(root) {
    const N = 16, FIT = 6, tank = mk(root, 'tank'), J = Array.from({ length: N }, () => mk(root, 'job')), la = mk(root, 'cap2', 'Memory'), num = mk(root, 'count', '<b></b><span>build jobs at once</span>');
    return (p, t, W, H, small) => {
      const nh = small ? 6 : 5.4, tw = W * 0.55, th = Math.min(H - nh - 2.4, small ? 9 : 7), y = H - th, pad = 0.4, jw = (tw - pad * 2) / FIT, inn = clamp(p / 0.32), cap = ramp(0.44, 0.7, p); box(tank, 0, y, tw, th); box(la, 0, y - 1.9, 12);
      let count = 0; J.forEach((e, i) => { const on = ramp((i / N) * 0.3, (i / N) * 0.3 + 0.06, p), over = i >= FIT, k = over ? ramp(0.44 + (N - i) * 0.012, 0.56 + (N - i) * 0.012, p) : 0, sq = (W - tw - 0.4) / (N - FIT), x = over ? tw + 0.5 + (i - FIT) * sq : pad + i * jw; if (on > 0.5 && k < 0.5) count++; box(e, x, y + pad + (1 - on) * -2 + k * 4, (over ? sq : jw) - 0.3, th - pad * 2, `rotate(${(k * 14).toFixed(1)}deg)`); show(e, on * (1 - k)); e.classList.toggle('over', over); });
      box(num, 0, 0, W, nh); num.firstChild.textContent = count; tank.classList.toggle('full', inn > 0.42 && cap < 0.6);
    };
  },
  // Time to replay a reply: quadratic before, close to linear after.
  321(root) {
    const s = mk(root, 'plot', '<svg><path class="ax"/><path class="q"/><path class="l"/></svg>'), svg = s.firstChild, [ax, q, l] = svg.children, a = mk(root, 'cap2', 'Before'), b = mk(root, 'cap2 red', 'After'), x = mk(root, 'cap2', 'Length of the reply'), y = mk(root, 'cap2', 'Time to reopen it');
    return (p, t, W, H, small) => {
      const h = H - 2.2, g = clamp((p - 0.06) / 0.66), n = 60; box(s, 0, 0, W, H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      ax.setAttribute('d', `M.1 0V${h}H${W}`); const pts = (f) => Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * g; return `${i ? 'L' : 'M'}${(u * W).toFixed(2)} ${(h - f(u) * h).toFixed(2)}`; }).join('');
      const Q = (u) => u * u * 1.9 + 0.02, L = (u) => u * 0.17 + 0.02; q.setAttribute('d', pts((u) => Math.min(1.2, Q(u)))); l.setAttribute('d', pts(L));
      const qu = Math.min(g, 0.6); box(a, qu * W - (small ? 5.2 : 6.5), Math.max(0, h - Q(qu) * h - 0.4), 6); show(a, ramp(0.2, 0.3, p)); box(b, clamp(g * W - 4, 0, W - 5), h - L(g) * h - 2.4, 6); show(b, ramp(0.2, 0.3, p)); box(x, W - 13, H - 1.5, 13); x.style.textAlign = 'right'; box(y, 0.9, 0, 12);
    };
  },
  // The desktop window gets the right-click menu a browser tab always had.
  310(root) {
    const txt = mk(root, 'pick', '<span>Copy this</span>'), items = ['Undo', 'Redo', '', 'Cut', 'Copy', 'Paste', '', 'Select All'], menu = mk(root, 'menu', items.map((i) => (i ? `<div>${i}</div>` : '<hr>')).join('')), cur = mk(root, 'cur', '<svg viewBox="0 0 24 24"><path d="M4 1.5V20.5L9.2 15.8L12.4 22.8L15.8 21.2L12.7 14.4H19.5Z"/></svg>');
    return (p, t, W, H, small) => {
      const sel = ramp(0.06, 0.24, p), open = ramp(0.32, 0.42, p), fs = small ? W / 5.3 : Math.min(H * 0.62, W / 7.2), mh = Math.min(H, small ? 15 : 15), row = mh / 8, mw = small ? 13 : 17, mx = small ? W - mw : W - mw - 1, my = H - mh;
      txt.style.fontSize = `${fs}em`; txt.style.transform = `translate(0,${small ? 0 : ((H - fs * 1.1) / 2 / fs).toFixed(3)}em)`; txt.firstChild.style.backgroundSize = `${(sel * 100).toFixed(1)}% 100%`;
      menu.style.fontSize = `${(row / 1.75).toFixed(3)}em`; const k = row / 1.75; menu.style.width = `${mw / k}em`; menu.style.transform = `translate(${mx / k}em,${my / k}em)`; menu.style.clipPath = `inset(0 ${((1 - open) * 100).toFixed(1)}% ${((1 - open) * 100).toFixed(1)}% 0 round .5em)`;
      const go = ramp(0.46, 0.64, p), cx = lerp(small ? W * 0.75 : mx, mx + mw * 0.55, go), cy = lerp(my + 0.2, my + row * 4.3, go); box(cur, lerp(W * 0.2, cx, ramp(0.2, 0.32, p)), lerp(H * 0.7, cy, ramp(0.2, 0.32, p)), small ? 2.6 : 3.4);
      [...menu.children].forEach((e, i) => e.classList.toggle('on', open > 0.9 && i === Math.min(4, Math.floor(go * 4.99)) && e.tagName === 'DIV'));
    };
  },
};

const day = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function buildMerged(root, openSource, pullUrl) {
  const all = openSource.flatMap((o, g) => o.pulls.map((pull) => ({ ...pull, o, g })));
  root.innerHTML = `<div class="stage"><h2 class="sr">Open source: ${all.length} merged pull requests</h2><div class="track"></div><div class="ticks"></div></div>`;
  const track = root.querySelector('.track'), ticks = root.querySelector('.ticks');
  const intro = mk(track, 'panel intro', `<div class="join" aria-hidden="true"><div class="row" data-t="MER"></div><div class="row" data-t="GED"></div></div><p>${all.length} pull requests of mine are now part of ${openSource.map((o) => o.name).join(' and ')}. Here is what each one does.</p>`);
  const panels = all.map((d) => {
    const e = mk(track, `panel g${d.g}`, `<div class="proj"><b>${d.o.name}</b><span>${d.o.about}</span></div><div class="demo" aria-hidden="true"></div><div class="foot"><h3>${d.title}</h3><div><p>${d.summary}</p><p class="ref"><a class="btn" href="${pullUrl(d.o.repo, d.number)}" target="_blank" rel="noreferrer">See it on GitHub</a><span>Merged ${day(d.date)}</span></p></div></div>`);
    e.style.left = `${(all.indexOf(d) + 1) * 100}%`; const demo = e.querySelector('.demo'); return { e, demo, proj: e.querySelector('.proj'), draw: scenes[d.number]?.(demo), d };
  });
  const buttons = all.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = d.g && !all[i - 1]?.g ? 'gap' : ''; b.setAttribute('aria-label', `${d.o.name}: ${d.title}`); b.innerHTML = '<i></i>'; ticks.append(b); return b; });
  let W = 1, size = [];
  return {
    intro, panels, buttons, count: panels.length + 1,
    measure() { W = innerWidth; const small = W < 760; size = panels.map(({ demo }) => { const w = demo.clientWidth, h = demo.clientHeight, s = small ? Math.min(w / 22, h / 17) : Math.min(w / 40, h / 15); demo.style.fontSize = `${s}px`; return [w / s, h / s, small]; }); },
    /** pos runs 0..count; the last part of every unit slides to the next panel. */
    draw(pos, t, reduced) {
      const n = panels.length, k = Math.min(n, Math.floor(pos)), f = pos - k, slide = k === n ? 0 : reduced ? 0 : ramp(0.84, 1, f), at = k + slide;
      track.style.transform = `translateX(${(-at * W).toFixed(1)}px)`; intro.style.visibility = at < 1 ? 'visible' : 'hidden';
      panels.forEach((s, i) => { const off = i + 1 - at, on = Math.abs(off) < 1; s.e.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; s.proj.style.transform = `translateX(${(-off * W).toFixed(1)}px)`; const local = i + 1 === k ? clamp(f / 0.8) : i + 1 < k ? 1 : 0; s.draw?.(reduced ? 1 : local, reduced ? 0 : t, ...size[i]); });
      const cur = Math.round(at); ticks.style.opacity = clamp((at - 0.4) * 2.5); ticks.style.color = cur && panels[cur - 1].d.g ? '#0a0a0b' : '#fff';
      buttons.forEach((b, i) => { b.firstChild.style.transform = `scaleX(${i + 1 < k ? 1 : i + 1 === k ? clamp(f / 0.84).toFixed(3) : 0})`; });
      return { k, f, tone: cur && panels[cur - 1].d.g ? '#0a0a0b' : '#fff' };
    },
  };
}

import { $, $$, Row, clamp, greedy, lerp, out, phone, ramp, reduced } from './lettering.js';

// Local Dive, working on this section's own controls: it reads what is on
// screen, marks the one you asked for, and does nothing until you allow it.
const HUES = [['Paper', '#f3f2ef', '#0a0a0b', '#ff3b14'], ['Blue', '#1f2fff', '#ffffff', '#ffb3d4'], ['Pink', '#ffb3d4', '#0a0a0b', '#ff3b14'], ['Red', '#ff3b14', '#0a0a0b', '#ffffff']];
export const buildDive = (root) => {
  $('.board', root).innerHTML = `
    <div class="ctl c-light"><button class="switch" type="button" role="switch" aria-checked="true" aria-label="Lights" data-n="Switch: Lights"><i></i></button></div>
    <div class="ctl c-hue" role="group" aria-label="Colour">${HUES.map(([n, c], i) => `<button type="button" class="hue" aria-pressed="${!i}" aria-label="${n}" data-n="Button: ${n}" style="--c:${c}"></button>`).join('')}</div>
    <div class="ctl c-wide" data-n="Slider: Width"><input class="wide" type="range" min="0" max="100" value="45" aria-label="Width of the name"><i></i></div>`;
  const stage = $('.stage', root), name = new Row($('.dive-name', root)), sw = $('.switch', root), hues = $$('.hue', root), slide = $('.wide', root), slideBox = $('.c-wide', root), says = $('.says', root), may = $('.may', root), hand = $('.hand', root), scan = $('.scan', root), chips = $$('.chips button', root), glow = $('.glow', root);
  const ctls = [sw, ...hues, slideBox, ...chips], marks = ctls.map((c) => { const m = document.createElement('div'); m.className = 'box'; m.innerHTML = `<b>${phone() && c.className === 'hue' ? c.ariaLabel : c.dataset.n ?? `Button: ${c.textContent}`}</b>`; $('.marks', root).append(m); return m; });
  let dark = false, hue = 0, wide = 45, wideNow = 0.45, task = null, phase = 'idle', t = 0, spots = [], hx = -200, hy = 0, sx = 0, sy = 0, started = false, reach = 0;
  const paint = () => { const [, g, ink, a] = HUES[hue]; root.style.setProperty('--g', dark ? '#050506' : g); root.style.setProperty('--t', dark ? '#f3f2ef' : ink); root.style.setProperty('--a', dark ? '#2a2a30' : a); root.style.setProperty('--m', dark ? '#5566ff' : hue === 1 ? '#0a0a0b' : '#1f2fff'); root.classList.toggle('off', dark); root.classList.toggle('blue', !dark && hue === 1); sw.setAttribute('aria-checked', String(!dark)); hues.forEach((h, i) => h.setAttribute('aria-pressed', String(i === hue))); };
  const lights = (v) => { dark = v; paint(); }, colour = (v) => { hue = v; paint(); }, width = (v) => { wide = v; slide.value = v; };
  const next = () => (hue + 1) % HUES.length;
  const TASKS = [
    { ask: () => (dark ? 'Turn the lights on' : 'Turn the lights off'), found: 'I found the switch.', el: () => sw, go: () => lights(!dark) },
    { ask: () => `Make it ${HUES[next()][0].toLowerCase()}`, found: 'I found the colour.', el: () => hues[next()], go: () => colour(next()) },
    { ask: () => (wide > 60 ? 'Squeeze the name' : 'Stretch the name'), found: 'I found the slider.', el: () => slideBox, go: () => width(wide > 60 ? 10 : 100) },
  ];
  const label = () => chips.forEach((c, i) => { c.textContent = TASKS[i].ask(); marks[6 + i].firstChild.textContent = `Button: ${c.textContent}`; c.classList.toggle('on', phase !== 'idle' && phase !== 'done' && task === TASKS[i]); });
  const say = (s) => { if (says.textContent !== s) says.textContent = s; };
  const run = (i) => {
    task = TASKS[i]; phase = 'read'; t = 0; started = true; may.classList.remove('on'); label(); say('Reading the controls on this screen');
    const o = stage.getBoundingClientRect(); spots = ctls.map((c) => { const r = c.getBoundingClientRect(); return [r.left - o.left, r.top - o.top, r.width, r.height, getComputedStyle(c).borderRadius]; });
    marks.forEach((m, k) => { const [x, y, w, h, r] = spots[k], g = phone() ? 5 : 9; Object.assign(m.style, { left: `${x - g}px`, top: `${y - g}px`, width: `${w + g * 2}px`, height: `${h + g * 2}px`, borderRadius: `${Math.min((r.includes('%') ? (parseFloat(r) / 100) * h : parseFloat(r) || 0) + g, h / 2 + g)}px` }); });
    sx = hx < 0 ? innerWidth * 1.04 : hx; sy = hx < 0 ? innerHeight * 0.3 : hy; reach = ctls.indexOf(task.el());
  };
  const allow = () => { if (phase !== 'ask') return; phase = 'do'; t = 0; may.classList.remove('on'); say('Doing it'); };
  $('.allow', root).addEventListener('click', allow); $('.no', root).addEventListener('click', () => { if (phase !== 'ask') return; phase = 'done'; t = 1; may.classList.remove('on'); say('Fine. Nothing was changed.'); label(); });
  chips.forEach((c, i) => c.addEventListener('click', () => run(i)));
  const own = (f) => () => { f(); phase = 'done'; t = 1; may.classList.remove('on'); say('You did that one yourself.'); label(); };
  sw.addEventListener('click', own(() => lights(!dark))); hues.forEach((h, i) => h.addEventListener('click', own(() => colour(i)))); slide.addEventListener('input', own(() => { wide = +slide.value; }));
  paint(); label(); say('What should it do?');
  return {
    tone: () => (dark ? '#f3f2ef' : HUES[hue][2]), ground: () => (dark ? '#050506' : HUES[hue][1]),
    reset: () => { if (phase === 'read' || phase === 'ask') { phase = 'idle'; started = false; may.classList.remove('on'); label(); } },
    draw(p, time, dt, mouse) {
      const W = innerWidth, H = stage.clientHeight, small = phone(); if (!started && p > 0.06) run(0); t += dt * (reduced ? 4 : 1);
      wideNow = lerp(wideNow, wide / 100, 1 - Math.exp(-dt * (reduced ? 60 : 7))); slideBox.style.setProperty('--v', wideNow.toFixed(4));
      const pad = parseFloat(getComputedStyle(says).getPropertyValue('--px')) || Math.min(40, Math.max(16, W * 0.024)), h = small ? H * 0.12 : H * 0.27;
      name.set(pad, small ? 66 : 70, lerp(small ? 0.5 : 0.3, 1, wideNow) * (W - pad * 2), h, greedy(name, 70, h, 0, time), dt);
      // In the dark only the part near the pointer is lit
      const gx = mouse.seen && !small ? mouse.x : W * (0.5 + 0.36 * Math.sin(time * 0.8)), gy = mouse.seen && !small ? mouse.y : H * 0.14; glow.style.setProperty('--x', `${gx.toFixed(0)}px`); glow.style.setProperty('--y', `${gy.toFixed(0)}px`);
      if (phase === 'idle' || !spots.length) return;
      const S = 1.15, bar = lerp(-0.02, 1.04, clamp(t / S)) * W; scan.style.transform = `translateX(${bar.toFixed(1)}px)`; scan.style.opacity = phase === 'read' && t < S && !reduced ? 1 : 0;
      const live = phase === 'read' || phase === 'ask' || phase === 'do', seen = spots.filter(([x, , w]) => bar > x + w / 2).length, fade = ramp(S + 0.35, S + 0.75, phase === 'read' ? t : 9);
      if (phase === 'read') say(t < S ? `Reading the controls on this screen: ${seen}` : `${ctls.length} controls. ${task.found}`);
      marks.forEach((m, k) => { const [x, , w] = spots[k], on = phase === 'read' ? out((t - ((x + w / 2) / W) * S) / 0.35) : 1, mine = k === reach, end = phase === 'do' ? 1 - ramp(0.2, 0.5, t) : 1; m.style.opacity = live ? on * (mine ? end : 1 - fade) : 0; m.style.transform = `scale(${(1 + (1 - on) * 0.25 + (mine && phase === 'ask' ? Math.sin(time * 4) * 0.008 : 0)).toFixed(3)})`; m.classList.toggle('mine', mine && fade > 0.5); });
      const [x, y, w, bh] = spots[reach], tx = reach === 5 ? x + w * clamp(wideNow, 0.12, 0.88) : x + w * (reach ? 0.6 : dark ? 0.3 : 0.72), ty = y + bh * 0.62, go = phase === 'read' ? ramp(S + 0.1, S + 1.05, t) : 1;
      if (live) { hx = lerp(sx, tx, go); hy = lerp(sy, ty, go) - Math.sin(go * Math.PI) * H * 0.12; }
      const press = phase === 'do' ? Math.sin(clamp(t / 0.3) * Math.PI) * 0.16 : 0; hand.style.transform = `translate(${hx.toFixed(1)}px,${hy.toFixed(1)}px) rotate(${((1 - go) * -26).toFixed(1)}deg) scale(${(1 - press).toFixed(3)})`; hand.style.opacity = live ? 1 : 1 - ramp(1.1, 1.6, t);
      if (phase === 'read' && t > S + 1.1) { phase = 'ask'; $('p', may).textContent = `${task.found} May I?`; may.classList.add('on'); say('Waiting for you'); const mw = may.offsetWidth, mh = may.offsetHeight; const [mx, my] = small ? [x + w / 2 - mw / 2, y - mh - 26] : reach > 0 && reach < 5 ? [x + w + 70, y + bh / 2 - mh * 0.4] : [x + w * 0.38 - mw / 2, y + bh / 2 - mh / 2]; may.style.left = `${clamp(mx, pad, W - mw - pad)}px`; may.style.top = `${clamp(my, H * 0.1, H - mh - 10)}px`; }
      if (phase === 'do' && t > 0.16 && task) { const k = task; task = null; k.go(); }
      if (phase === 'do' && t > 0.8) { phase = 'done'; t = 0.8; say('Done. Ask for something else.'); label(); }
    },
  };
};

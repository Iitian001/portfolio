// Elastic lettering: every letter gets a share of the row, and the font's own
// width axis does the stretching. A small scale covers what the axis cannot.
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const out = (t) => 1 - (1 - clamp(t)) ** 4;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = () => innerWidth < 760;

const probe = document.createElement('span');
probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:900 200px Anybody';
const shed = document.createElement('div'); shed.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:hidden'; shed.append(probe); document.body.append(shed);
const advance = (text, wdth) => { probe.style.fontVariationSettings = `"wdth" ${wdth},"wght" 900`; probe.textContent = text; return probe.getBoundingClientRect().width / 200; };
// The axis is not linear, so interpolate through three measured widths.
const known = new Map();
export const three = (text) => { if (!known.has(text)) known.set(text, [advance(text, 50), advance(text, 100), advance(text, 150)]); return known.get(text); };
export const solve = ([n, m, b], em) => clamp(em < m ? 50 + (50 * (em - n)) / (m - n) : 100 + (50 * (em - m)) / (b - m), 50, 150);
export const widthAt = ([n, m, b], wd) => (wd < 100 ? lerp(n, m, (wd - 50) / 50) : lerp(m, b, (wd - 100) / 50));
export const font = { CAP: 0.7, TOP: 0.15 };
export const measureFont = () => {
  known.clear(); const g = document.createElement('canvas').getContext('2d'); g.font = '900 200px Anybody'; const f = g.measureText('H');
  font.CAP = f.actualBoundingBoxAscent / 200; font.TOP = 0.5 - (f.fontBoundingBoxAscent + f.fontBoundingBoxDescent) / 400 + f.fontBoundingBoxAscent / 200 - font.CAP;
};
export const mouse = { x: innerWidth * 0.2, y: innerHeight * 0.3, sx: 0, sy: 0, seen: false, at: -9 };

export class Row {
  constructor(el, text = el.dataset.t) { this.el = el; this.grow = []; this.write(text); }
  /** Swap the letters; ones already on screen keep their size, new ones grow from nothing. */
  write(text) { if (text === this.text) return; this.text = text; this.t = [...text]; this.el.innerHTML = this.t.map(() => '<i></i>').join(''); this.i = [...this.el.children]; this.i.forEach((e, k) => { e.textContent = this.t[k]; }); this.grow = this.t.map((c, k) => this.grow[k] ?? 0.02); this.a = null; }
  measure() { this.a = this.t.map(three); }
  /** x, y, w, h in pixels; weight(index) says how greedy a letter is. */
  set(x, y, w, h, weight, dt) {
    if (!this.a) this.measure();
    const fs = h / font.CAP, first = three('H')[1], target = this.t.map((c, k) => (c === ' ' ? 0.35 : (this.a[k][1] / first) ** 0.6) * weight(k));
    this.grow = this.grow.map((g, k) => lerp(g, target[k], 1 - Math.exp(-dt * 9)));
    const sum = this.grow.reduce((s, g) => s + g, 0); let at = 0;
    this.el.style.fontSize = `${fs.toFixed(1)}px`; this.el.style.transform = `translate(${x.toFixed(1)}px,${(y - font.TOP * fs).toFixed(1)}px)`;
    this.mid = []; this.end = [];
    this.i.forEach((el, k) => {
      const lw = (this.grow[k] / sum) * w, em = lw / fs, wd = solve(this.a[k], em), adv = widthAt(this.a[k], wd) || 1;
      el.style.fontVariationSettings = `"wdth" ${wd.toFixed(1)},"wght" 900`; el.style.transform = `translateX(${at.toFixed(1)}px) scaleX(${(em / adv).toFixed(4)})`;
      this.mid[k] = x + at + lw / 2; at += lw; this.end[k] = x + at;
    });
  }
}
export const greedy = (row, y0, h, phase, time) => (k) => {
  const x = row.mid?.[k] ?? 0, near = Math.exp(-(((x - mouse.x) / (innerWidth * 0.13)) ** 2)) * (mouse.seen && !phone() ? Math.exp(-(((y0 + h / 2 - mouse.y) / (innerHeight * 0.33)) ** 2)) : 0);
  return 1 + near * 1.9 + (reduced ? 0 : 0.42 * Math.max(0, Math.sin(time * 1.15 - k * 0.75 - phase)) ** 3);
};

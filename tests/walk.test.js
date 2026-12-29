import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import scene from '../src/building/scene.json';
import { makePath } from '../src/path.js';

const rings = scene.letters.flatMap((l, i) => [l.p, ...(l.h ? [l.h] : [])].map((r) => ({ i, hole: r === l.h, r: r.map(([x, y]) => [x + i * scene.adv, y]) })));
const within = (r, x, y) => r.reduce((c, [xi, yi], k) => { const [xj, yj] = r[(k + r.length - 1) % r.length]; return yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi ? !c : c; }, false);
const gap = (x, y) => Math.min(...rings.flatMap(({ r }) => r.map(([ax, ay], k) => { const [bx, by] = r[(k + 1) % r.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); })));

describe('the walk', () => {
  const path = makePath(); path.fit(1.6);
  it('never touches a wall', () => {
    const p = new THREE.Vector3(), l = new THREE.Vector3(), bad = [];
    for (let s = 0; s < path.ids.contact + 0.8; s += 0.03) {
      path.sample(s, p, l); const x = p.x, y = -p.z;
      if (scene.passages.some(([a, b, c]) => x > a - 1.3 && x < b + 1.3 && Math.abs(y - c) < 0.95)) continue;
      const inside = Array.from({ length: 8 }, (_, i) => i).some((i) => rings.filter((q) => q.i === i).every((q) => within(q.r, x, y) !== q.hole));
      if (!inside || gap(x, y) < 0.5) bad.push([s.toFixed(2), x.toFixed(1), y.toFixed(1)].join(' '));
    }
    expect(bad).toEqual([]);
  });
  it('visits every section in the page, in order', () => {
    const order = ['top', 'work', 'ui', 'local-dive', 'design-craft', 'open-source', 'about', 'certificates', 'contact', 'shreyash'];
    expect(Object.keys(path.ids)).toEqual(order);
    expect(order.map((k) => path.ids[k])).toEqual(order.map((k) => path.ids[k]).sort((a, b) => a - b));
  });
  it('ends high enough to fit the whole name on any screen', () => {
    for (const a of [0.45, 0.56, 1.33, 1.78, 2.4]) { path.fit(a); const half = Math.tan((17 * Math.PI) / 180) * path.top; expect(path.tall ? half : half * a).toBeGreaterThan(93.3); }
  });
});

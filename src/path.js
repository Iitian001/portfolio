// The walk. Every key is [room, x, y, height, look x, look y, look height, fov, screens of scrolling to the next key].
// x and y are metres on the floor plan, measured from the letter's lower left corner.
import * as THREE from 'three';
import scene from './building/scene.json';

const KEYS = [
  [0, 12.6, 3.15, 1.45, 21, 3, 2.35, 48, 0.5, 'top'],
  [0, 13.9, 4.4, 1.6, 21, 3.8, 2.2, 47, 0.45],
  [0, 16.6, 5.1, 1.62, 20.6, 7.6, 1.9, 48, 0.4],
  [0, 18.7, 7.2, 1.62, 21.2, 12, 1.8, 48, 0.4],
  [0, 20.4, 10.1, 1.62, 26, 10.6, 1.9, 48, 0.35],
  [1, -1, 10.5, 1.62, 5.9, 10.5, 2.4, 46, 0.6, 'work'],
  [1, 1.1, 10.5, 1.7, 5.9, 10.5, 2.7, 46, 0.8],
  [1, 1.9, 13.4, 1.7, 3.2, 26, 2.6, 46, 0.6],
  [1, 2.9, 20.6, 1.7, 3, 30, 2.7, 46, 0.8],
  [1, 4.4, 20.2, 1.7, 12, 18.2, 2.4, 50, 0.5],
  [1, 7.6, 18, 1.7, 17, 18, 2.45, 52, 0.8],
  [1, 13, 18, 1.7, 22, 18, 2.6, 50, 0.6],
  [1, 16.6, 18.2, 1.7, 21.9, 18.6, 2.7, 48, 0.6],
  [1, 18.6, 21.4, 1.7, 19.6, 34, 2.8, 48, 0.6],
  [1, 19.6, 24.8, 1.65, 26, 26.6, 2.1, 48, 0.4],
  [2, -0.6, 25.5, 1.65, 5.9, 25.5, 2.4, 48, 0.8, 'ui'],
  [2, 2.2, 27.6, 1.7, 2.6, 34, 2.4, 50, 0.6],
  [2, 4.3, 31.6, 1.7, 10.6, 33.6, 2.3, 50, 0.6],
  [2, 9.4, 33, 1.7, 16.5, 32.8, 2.3, 50, 0.6],
  [2, 15.6, 32.4, 1.7, 21, 29.2, 2.4, 48, 0.6],
  [2, 18.8, 29, 1.7, 18.2, 22.5, 2.2, 48, 0.6],
  [2, 19, 24.2, 1.7, 19.4, 17.5, 2.1, 50, 0.6],
  [2, 17.9, 18.6, 1.7, 18.2, 11, 2.2, 50, 0.6],
  [2, 18.9, 13, 1.7, 19, 3, 2.3, 48, 0.6],
  [2, 19.9, 7.9, 1.65, 24, 6.8, 2, 48, 0.4],
  [3, 0.9, 7.2, 1.62, 6, 8, 1.9, 50, 0.4],
  [3, 1.3, 8.8, 1.7, 5.95, 10.3, 2.4, 52, 0.7, 'local-dive'],
  [3, 0.7, 10.5, 1.8, 5.95, 10.5, 2.4, 56, 1.1],
  [3, 1.6, 7.6, 1.7, 7, 3.4, 1.9, 52, 0.5],
  [3, 6.5, 3, 1.65, 20, 3, 1.8, 50, 0.6],
  [3, 20.6, 3, 1.65, 32, 3, 1.75, 50, 0.6],
  [4, 9.3, 3.2, 1.65, 11, 12, 2.2, 52, 0.5],
  [4, 11, 8.2, 1.7, 11, 25, 3, 48, 0.6, 'design-craft'],
  [4, 11, 11.8, 1.8, 11, 25, 3.05, 54, 1],
  [4, 12.6, 18.2, 1.7, 17.6, 27.2, 2.6, 50, 0.5],
  [4, 16.8, 26.2, 1.65, 24, 27, 1.8, 50, 0.5],
  [5, -1.2, 27, 1.65, 5.9, 25.6, 2.5, 52, 0.6, 'open-source'],
  [5, 2.4, 28.6, 1.7, 5.4, 34, 2.2, 54, 0.6],
  [5, 5, 32.6, 1.7, 12, 33.1, 2.1, 54, 0.8],
  [5, 10, 33, 1.7, 17.4, 32.8, 2.1, 54, 0.8],
  [5, 15.6, 32.8, 1.7, 20, 27, 2.2, 54, 0.7],
  [5, 18.8, 28.6, 1.7, 19, 20, 2.1, 54, 0.8],
  [5, 19, 22.5, 1.7, 19, 13, 2.1, 54, 0.8],
  [5, 19, 15.5, 1.7, 19, 6, 2.1, 54, 0.8],
  [5, 19, 8, 1.7, 19.6, 0, 2, 54, 0.7],
  [5, 19.4, 4, 1.65, 26, 3, 1.8, 52, 0.4],
  [6, -1.2, 3, 1.65, 10, 3, 2.2, 52, 0.6, 'about'],
  [6, 5, 3, 1.7, 18, 3, 2.4, 52, 0.9],
  [6, 11, 3, 1.7, 21.9, 3, 2.6, 50, 0.7],
  [6, 16.4, 3.1, 1.75, 21.9, 3, 2.78, 50, 1, 'certificates'],
  [6, 18.4, 6.2, 1.65, 21, 11, 1.9, 50, 0.4],
  [6, 20.3, 10.1, 1.65, 26, 10.5, 1.9, 50, 0.4],
  [7, 0.9, 10.3, 1.7, 5.95, 9.4, 2.5, 56, 0.5],
  [7, 0.6, 8.6, 1.9, 5.95, 8.6, 2.45, 62, 1.1, 'contact'],
  [7, 1.6, 12.4, 7, 4, 20, 1.5, 56, 0.5],
  [6, 14, 6, 34, 6, 20, 0, 50, 0.7],
];
// The last stretch rises until the whole building fits, so it is set per screen shape.
const END = 'shreyash';

export const W = (x, y, h = 0) => new THREE.Vector3(x, h, -y);
export const at = (room, x, y, h = 0) => W(room * scene.adv + x, y, h);
const mid = (scene.adv * 7 + 22) / 2;

export function makePath() {
  let pos, look, fov, start, total, ids;
  const p = { ids: {} };
  p.fit = (aspect) => {
    const tall = aspect < 0.8, keys = KEYS.map((k) => [at(k[0], k[1], k[2], k[3]), at(k[0], k[4], k[5], k[6]), k[7], k[8], k[9]]);
    const f = 34, half = Math.tan((f * Math.PI) / 360), h = tall ? 97 / half : Math.max(98 / (half * aspect), 40 / half);
    keys.push([W(mid + (tall ? 0 : 6), 17, h * 0.62), W(mid, 18, 0), 40, 0.9], [W(mid, 18, h), W(mid, 18.01, 0), f, 0, END]);
    p.top = h; p.tall = tall;
    pos = new THREE.CatmullRomCurve3(keys.map((k) => k[0]), false, 'centripetal'); look = new THREE.CatmullRomCurve3(keys.map((k) => k[1]), false, 'centripetal');
    fov = keys.map((k) => k[2]); start = [0]; keys.forEach((k, i) => start.push(start[i] + k[3])); total = start[keys.length - 1]; ids = {};
    keys.forEach((k, i) => { if (k[4]) ids[k[4]] = start[i]; });
    p.total = total; p.ids = ids; p.count = keys.length;
  };
  // s is in screens of scrolling
  p.u = (s) => { s = Math.min(Math.max(s, 0), total); let i = 0; while (i < fov.length - 2 && s >= start[i + 1]) i++; return i + Math.min(1, (s - start[i]) / Math.max(1e-6, start[i + 1] - start[i])); };
  p.sample = (s, outPos, outLook) => {
    const u = p.u(s), n = fov.length - 1; pos.getPoint(u / n, outPos); look.getPoint(u / n, outLook);
    const i = Math.min(n - 1, Math.floor(u)), f = u - i; return fov[i] + (fov[i + 1] - fov[i]) * f * f * (3 - 2 * f);
  };
  return p;
}

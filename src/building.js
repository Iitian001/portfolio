// The building: eight rooms shaped like the letters of the name. Their light was
// rendered once in Blender (see tools/bake) and is read back here from textures.
import * as THREE from 'three';
import scene from './building/scene.json';

const files = import.meta.glob('./light/*.webp', { eager: true, query: '?url', import: 'default' });
const geos = import.meta.glob('./building/geo*.json', { eager: true, import: 'default' });
export const lightUrl = (n) => files[`./light/${n}.webp`];
export const RANGE = 6;
// Exposure per room, so deep blue and pale rooms read equally bright
const SAT = [1.12, 1.5, 1.5, 1.25, 1.2, 1.25, 1.1, 1.05], GAIN = [1, 0.95, 1, 1.5, 1.1, 1.05, 1.05, 1.3];

export const glow = { time: { value: 0 }, power: { value: 0 }, rise: { value: 0 }, off: { value: 0 }, refl: { value: null }, reflM: { value: new THREE.Matrix4() }, reflOn: { value: 1 } };
const decode = `vec3 lit(sampler2D m, vec2 u){ vec3 c = texture2D(m, u).rgb; return c * c * ${RANGE.toFixed(1)}; }`;
// Lights come on room by room when the page opens
const wake = 'float wake(float x){ float d = power * 230. - x; return d <= 0. ? 0. : clamp(d / 7., 0., 1.) * (d < 9. ? step(.35, fract(sin(floor(d * 3.) * 12.9) * 43758.5)) * .6 + .4 : 1.); }';

const roomMaterial = (lm, lmOff) => new THREE.ShaderMaterial({
  uniforms: { ...glow, lm: { value: lm }, lmOff: { value: lmOff ?? lm }, dark: { value: 0 }, gain: { value: 1 }, sat: { value: 1 } },
  vertexShader: `attribute float flat01; varying vec2 vUv; varying vec3 vP; varying float vF; varying vec4 vR; uniform mat4 reflM;
    void main(){ vUv = uv; vP = position; vF = flat01; vR = reflM * vec4(position, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
  fragmentShader: `uniform sampler2D lm, lmOff, refl; uniform float power, time, rise, dark, gain, sat, reflOn; varying vec2 vUv; varying vec3 vP; varying float vF; varying vec4 vR; ${decode} ${wake}
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main(){
      vec2 j = vUv + (vec2(hash(gl_FragCoord.xy), hash(gl_FragCoord.yx + 7.)) - .5) * .0022; vec3 on = lit(lm, j), c = mix(on, lit(lmOff, j), dark);
      // Grade: deeper colour and shadow than the raw light
      float y = dot(c, vec3(.3, .5, .2)); c = max(mix(vec3(y), c, sat), 0.); c *= pow(max(y, 1e-4) / .22, .42) * gain * wake(vP.x);
      if (vF < .5) {
        // Fine plaster grain, and a soft fall-off towards the open top
        vec2 q = vec2(vP.x + vP.z, vP.y); float g = noise(q * 9.) * .5 + noise(q * 31.) * .5;
        c *= mix(1.3, .62, smoothstep(.3, 6.2, vP.y)) * (.965 + .07 * g);
      } else {
        vec3 v = normalize(cameraPosition - vP); float g = noise(vP.xz * 1.7) * .6 + noise(vP.xz * 7.) * .4, fr = .16 + .72 * pow(1. - clamp(v.y, 0., 1.), 2.6);
        vec3 base = c * mix(.2 + .07 * g, 1.7, rise);
        vec2 r = vR.xy / vR.w; vec3 m = textureLod(refl, r, .8 + g * 1.7).rgb * .6 + textureLod(refl, r, 3.4).rgb * .4;
        c = base + m * fr * (.86 + .14 * g) * reflOn;
      }
      gl_FragColor = vec4(c, 1.);
    }`,
});

const edgesOf = (l) => [l.p, ...(l.h ? [l.h] : [])].flatMap((r, hole) => { const area = r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0), s = (area > 0 ? 1 : -1) * (hole ? -1 : 1); return r.map((a, i) => { const b = r[(i + 1) % r.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; return { a, b, d, len, n: [-d[1] * s, d[0] * s] }; }); });

export const edges = scene.letters.map(edgesOf);
// Doors are cut where a passage meets a wall
const doorEnds = scene.passages.map(() => []);
const doorsOn = (i, e) => scene.passages.flatMap(([x0, x1, y], k) => [x0, x1].flatMap((x, side) => {
  if (Math.abs(e.d[1]) < 0.1) return []; const t = (y - e.a[1]) / e.d[1], hit = i * scene.adv + e.a[0] + e.d[0] * t;
  if (t <= 0 || t >= e.len || Math.abs(hit - x) > 1) return [];
  const span = [t - scene.DW / 2, t + scene.DW / 2]; doorEnds[k][side] = span.map((q) => [i * scene.adv + e.a[0] + e.d[0] * q, e.a[1] + e.d[1] * q]).sort((a, b) => a[1] - b[1]); return [span];
})).sort((a, b) => a[0] - b[0]);

const quads = (list, extra = {}) => {
  const g = new THREE.BufferGeometry(), pos = [], idx = []; list.forEach((q, i) => { q.forEach((v) => pos.push(v[0], v[2], -v[1])); const o = i * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); Object.entries(extra).forEach(([k, [arr, n]]) => g.setAttribute(k, new THREE.Float32BufferAttribute(arr, n))); return g;
};

export function buildBuilding(world, texture) {
  const rooms = scene.letters.map((l, i) => {
    const group = new THREE.Group(), geo = geos[`./building/geo${i}.json`], g = new THREE.BufferGeometry(), p = [];
    for (let k = 0; k < geo.pos.length; k += 3) p.push(geo.pos[k], geo.pos[k + 2], -geo.pos[k + 1]);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(geo.uv, 2)); g.setAttribute('flat01', new THREE.Float32BufferAttribute(geo.floor, 1));
    const m = new THREE.Mesh(g, roomMaterial(texture(lightUrl(`room${i}`), true), i === 3 ? texture(lightUrl('room3off'), true) : null)); m.name = `room${i}`; m.material.uniforms.gain.value = GAIN[i]; m.material.uniforms.sat.value = SAT[i]; group.add(m);
    const strips = []; edges[i].forEach((e) => { let t0 = 0; const P = (t, z) => [i * scene.adv + e.a[0] + e.d[0] * t - e.n[0] * 0.02, e.a[1] + e.d[1] * t - e.n[1] * 0.02, z]; const add = (a, b) => b - a > 0.01 && strips.push([P(a, 0), P(b, 0), P(b, 0.17), P(a, 0.17)]); doorsOn(i, e).forEach(([a, b]) => { add(t0 || -0.03, a); t0 = b; }); add(t0 || -0.03, e.len + 0.03); });
    const sm = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { power: glow.power, dark: { value: 0 }, a: { value: new THREE.Vector3(...l.a) }, b: { value: new THREE.Vector3(...l.b) }, x0: { value: i * scene.adv } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 a, b; uniform float x0, power, dark; varying vec3 vP; ${wake} void main(){ vec3 c = mix(a, b, clamp((vP.x - x0) / 22., 0., 1.)); gl_FragColor = vec4((c * 5. + .35) * wake(vP.x) * (1. - dark), 1.); }`,
    });
    group.add(new THREE.Mesh(quads(strips), sm)); world.add(group);
    const things = new THREE.Group(); group.add(things);
    return { group, things, mat: m.material, strip: sm, set dark(v) { m.material.uniforms.dark.value = v; sm.uniforms.dark.value = v; } };
  });
  const passages = scene.passages.map((_, k) => {
    const [[a0, a1], [b0, b1]] = doorEnds[k], H = scene.DH, v = (q, z) => [q[0], q[1], z];
    const g = quads([[v(a0, 0), v(b0, 0), v(b1, 0), v(a1, 0)], [v(a0, 0), v(a0, H), v(b0, H), v(b0, 0)], [v(a1, 0), v(b1, 0), v(b1, H), v(a1, H)], [v(a0, H), v(a1, H), v(b1, H), v(b0, H)]]);
    const c0 = new THREE.Vector3(...scene.letters[k].b), c1 = new THREE.Vector3(...scene.letters[k + 1].a);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { c0: { value: c0 }, c1: { value: c1 }, ends: { value: new THREE.Vector2(a0[0], b0[0]) }, power: glow.power },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 c0, c1; uniform vec2 ends; uniform float power; varying vec3 vP; ${wake} void main(){ float a = max(0., vP.x - ends.x), b = max(0., ends.y - vP.x); vec3 c = c0 * exp(-a * .55) + c1 * exp(-b * .55); gl_FragColor = vec4(c * .16 * wake(vP.x), 1.); }`,
    })); world.add(m); return m;
  });
  return { rooms, passages };
}

// Everything mirrored in the polished floor
export function buildMirror(size = 512) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }), cam = new THREE.PerspectiveCamera(), dir = new THREE.Vector3(), up = new THREE.Vector3();
  glow.refl.value = rt.texture;
  return {
    rt, resize: (w, h) => rt.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))),
    render(gl, world, main, hidden) {
      main.updateMatrixWorld(); cam.position.copy(main.position).y *= -1; main.getWorldDirection(dir); dir.y *= -1; up.set(0, 1, 0).applyQuaternion(main.quaternion); up.y *= -1;
      cam.up.copy(up).negate(); cam.lookAt(dir.add(cam.position)); cam.updateMatrixWorld(); cam.projectionMatrix.copy(main.projectionMatrix); cam.projectionMatrix.elements[9] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      glow.reflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      hidden.forEach((o) => { o.visible = false; }); gl.setRenderTarget(rt); gl.clear(); gl.render(world, cam); hidden.forEach((o) => { o.visible = true; });
    },
  };
}

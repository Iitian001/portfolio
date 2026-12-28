import * as THREE from 'three';
import { buildNav, buildPage, clamp, lerp, makeRenderer, noiseBuffer, phone, reduced, rng, run, smooth, soundToggle } from '../shared/core.js';
import * as shapes from './shapes.js';

const sections = buildPage({
  start: 'I build web apps and the AI inside them.',
  hint: phone() ? 'Touch and hold to scatter me. Scroll to keep generating.' : 'Move to push me around, press and hold to scatter me, scroll to keep generating.',
  merged: 'Merged',
  mergedText: 'Twelve of my pull requests, flowing into two AI projects.',
  contact: 'Make something with me',
});
const names = ['Shreyash', 'ArtBloom', 'ui.artbloom', 'Local Dive', 'Design Craft', 'Merged', 'Contact'];
const navLinks = buildNav(names);

const renderer = makeRenderer({ antialias: false, alpha: false });
renderer.setClearColor(0x08070a);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
camera.position.z = 6.4;

const SIDE = phone() ? 210 : 340, N = SIDE * SIDE;
const texture = (data, type) => { const t = new THREE.DataTexture(data, SIDE, SIDE, THREE.RGBAFormat, type); t.needsUpdate = true; return t; };

/** Bakes a shape into two textures: where each particle goes, and its colour. */
const bake = (fill) => {
  const pos = new Float32Array(N * 4), col = new Uint8Array(N * 4);
  let i = 0;
  fill((x, y, z, c, size = 1, extra = 0) => {
    if (i >= N) return;
    pos.set([x, y, z, extra], i * 4);
    col.set([clamp(c[0]) * 255, clamp(c[1]) * 255, clamp(c[2]) * 255, clamp(size / 2) * 255], i * 4);
    i++;
  });
  return { pos: texture(pos, THREE.FloatType), col: texture(col, THREE.UnsignedByteType) };
};
const seed = (k) => rng(k * 7919 + 11);
const noise = { ...bake(shapes.noise(N, seed(1))), kind: 3, turn: 0 };
const forms = [
  noise, // the portrait replaces this as soon as its images arrive
  { ...bake(shapes.lotus(N, seed(3))), kind: 0, turn: 0.35, tilt: 0.5, scale: 1.08 },
  { ...bake(shapes.windows(N, seed(4))), kind: 0, turn: 0, sway: 0.16, scale: 0.95, x: 0.55 },
  { ...bake(shapes.diver(N, seed(5))), kind: 0, turn: 0, sway: 0.5, scale: 1 },
  { ...bake(shapes.pencil(N, seed(6))), kind: 0, turn: 0, sway: 0.4, scale: 1 },
  { ...bake(shapes.merge(N, seed(7))), kind: 1, turn: 0, sway: 0.1, scale: 1 },
  { ...bake(shapes.galaxy(N, seed(8))), kind: 2, turn: 0, tilt: 1.12, scale: 1.5, center: true },
];

const geometry = new THREE.BufferGeometry();
const uv = new Float32Array(N * 3), rand = new Float32Array(N * 4), r = seed(9);
for (let i = 0; i < N; i++) { uv[i * 3] = ((i % SIDE) + 0.5) / SIDE; uv[i * 3 + 1] = (((i / SIDE) | 0) + 0.5) / SIDE; for (let k = 0; k < 4; k++) rand[i * 4 + k] = r(); }
geometry.setAttribute('position', new THREE.BufferAttribute(uv, 3));
geometry.setAttribute('rand', new THREE.BufferAttribute(rand, 4));

const TRAIL = 12;
const uniforms = {
  uA: { value: noise.pos }, uB: { value: noise.pos }, uCA: { value: noise.col }, uCB: { value: noise.col }, uN: { value: noise.pos }, uCN: { value: noise.col },
  uKindA: { value: 3 }, uKindB: { value: 3 }, uMatA: { value: new THREE.Matrix4() }, uMatB: { value: new THREE.Matrix4() },
  uMix: { value: 0 }, uHold: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uView: { value: new THREE.Vector2(1, 1) }, uBlast: { value: new THREE.Vector4(0, 0, 0, 0) },
  uTrail: { value: Array.from({ length: TRAIL }, () => new THREE.Vector4(0, 0, 0, 0)) }, uDim: { value: 1 },
};
const material = new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */`
    uniform sampler2D uA, uB, uCA, uCB, uN, uCN;
    uniform int uKindA, uKindB;
    uniform mat4 uMatA, uMatB;
    uniform float uMix, uHold, uTime, uSize;
    uniform vec2 uView;
    uniform vec4 uBlast, uTrail[${TRAIL}];
    attribute vec4 rand;
    varying vec3 vColor;
    varying float vGlow;

    vec3 flow(vec3 p, float t) { // cheap swirling field
      return vec3(sin(p.y * 1.7 + t) + sin(p.z * 2.3 - t * .7), sin(p.z * 1.9 + t * .9) + sin(p.x * 2.1 + t * .6), sin(p.x * 1.6 - t * .8) + sin(p.y * 2.4 + t)) * .5;
    }
    vec3 place(int kind, vec4 d, mat4 m) {
      if (kind == 1) { // streams of pull requests
        bool blue = d.x < 5. || d.x == 20.;
        vec3 core = vec3(blue ? -.95 : 1.05, blue ? .62 : -.55, 0.);
        float size = blue ? .52 : .62;
        vec3 p;
        if (d.x > 15.) {
          float a = d.w + uTime * (.5 + .5 * d.y), u = d.y * 2. - 1.;
          float s = sqrt(1. - u * u), rr = size * (.35 + .65 * d.z);
          p = core + rr * vec3(cos(a) * s, u, sin(a) * s);
        } else {
          float t = fract(d.y + uTime * (.045 + .02 * fract(d.x * .37))), i = d.x;
          float a = blue ? .1 + i * .42 : -.05 - (i - 5.) * .27;
          vec3 far = core + vec3(cos(a) * 3.6, sin(a) * 2.9, sin(i * 2.4) * 1.8);
          vec3 mid = mix(far, core, .5) + vec3(sin(i * 1.7) * .9, cos(i * 2.9) * .7, cos(i * 1.3) * .9);
          p = mix(mix(far, mid, t), mix(mid, core, t), t);
          p += d.z * (1.6 - t) * vec3(cos(d.w), sin(d.w), cos(d.w * 1.7));
        }
        return (m * vec4(p, 1.)).xyz;
      }
      if (kind == 2) { // disc around the last word
        float a = d.y + uTime * .55 / pow(d.x, 1.4);
        return (m * vec4(cos(a) * d.x, d.z, sin(a) * d.x, 1.)).xyz;
      }
      if (kind == 3) {
        float f = floor(uTime * 14. + rand.w * 3.);
        vec3 j = fract(sin(vec3(f + rand.x * 91., f * 1.3 + rand.y * 57., f * .7 + rand.z * 33.)) * 43758.5) - .5;
        return d.xyz + j * .55;
      }
      return (m * vec4(d.xyz, 1.)).xyz;
    }
    void main() {
      vec2 uv = position.xy;
      vec4 a = texture2D(uA, uv), b = texture2D(uB, uv), ca = texture2D(uCA, uv), cb = texture2D(uCB, uv);
      float m = smoothstep(0., 1., clamp(uMix * 1.55 - rand.x * .55, 0., 1.));
      vec3 p = mix(place(uKindA, a, uMatA), place(uKindB, b, uMatB), m);
      float loose = sin(m * 3.14159);
      p += flow(p * 1.1 + rand.xyz * .6, uTime * .5) * loose * 1.15;
      vec3 c = mix(ca.rgb, cb.rgb, m);
      c += loose * vec3(.22, .07, .02);

      // Press and hold: back to static.
      vec4 n = texture2D(uN, uv);
      float h = smoothstep(0., 1., clamp(uHold * 1.4 - rand.y * .4, 0., 1.));
      p = mix(p, place(3, n, uMatA) + flow(p, uTime) * .3, h);
      c = mix(c, texture2D(uCN, uv).rgb, h * .8);
      p += (rand.xyz - .5) * .012 * sin(uTime * 2. + rand.w * 40.);

      // The pointer parts the cloud and leaves a wake that closes slowly.
      float heat = 0.;
      for (int i = 0; i < ${TRAIL}; i++) {
        vec2 d = p.xy - uTrail[i].xy;
        float q = length(d) + 1e-4, w = uTrail[i].z * smoothstep(.62, 0., q);
        p.xy += d / q * w * (.24 + rand.z * .3);
        p.z += w * (rand.w - .35) * 1.3;
        heat += w;
      }
      float ring = uBlast.z * exp(-pow((length(p.xy - uBlast.xy) - uBlast.w) * 2.6, 2.));
      p += normalize(vec3(p.xy - uBlast.xy, rand.w - .3) + 1e-4) * ring * (.5 + rand.x);
      c += heat * vec3(.5, .22, .1) + ring * vec3(.6, .3, .15);

      vec4 mv = viewMatrix * vec4(p, 1.);
      gl_Position = projectionMatrix * mv;
      float s = mix(ca.a, cb.a, m) * 2.;
      gl_PointSize = uSize * s * (.75 + rand.z * .7) * 6.4 / -mv.z;
      vColor = c;
      vGlow = .55 + .45 * sin(uTime * (1. + rand.x * 2.) + rand.y * 40.);
    }`,
  fragmentShader: /* glsl */`
    uniform float uDim;
    varying vec3 vColor;
    varying float vGlow;
    void main() {
      float d = length(gl_PointCoord - .5) * 2.;
      float a = exp(-d * d * 3.2) - .04;
      if (a <= 0.) discard;
      gl_FragColor = vec4(vColor * (.72 + vGlow * .34) * uDim, a);
    }`,
});
const points = new THREE.Points(geometry, material);
points.frustumCulled = false;
scene.add(points);

const sound = soundToggle((ctx, out) => {
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noiseBuffer(ctx, 4); src.loop = true; filter.type = 'bandpass'; filter.Q.value = 0.8; g.gain.value = 0.12;
  src.connect(filter).connect(g).connect(out); src.start();
  const pad = [110, 164.8, 220, 277.2].map((f, i) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = i * 3 - 4; og.gain.value = 0.035; o.connect(og).connect(out); o.start(); return og; });
  return { mix: (loose) => { filter.frequency.setTargetAtTime(240 + loose * 2600, ctx.currentTime, 0.08); g.gain.setTargetAtTime(0.05 + loose * 0.4, ctx.currentTime, 0.08); pad.forEach((p) => p.gain.setTargetAtTime(0.04 * (1 - loose), ctx.currentTime, 0.2)); } };
});

const label = document.querySelector('.steps b'), bar = document.querySelector('.steps i');
let intro = reduced ? 1 : 0, introStart = -1, hold = 0, trailAt = 0, blastAge = 9;
const rot = new THREE.Matrix4(), euler = new THREE.Euler(), move = new THREE.Matrix4(), scale = new THREE.Matrix4();
const pose = (form, state, target) => {
  const { time, pointer } = state, small = phone();
  euler.set((form.tilt ?? 0) - pointer.sy * 0.14, (form.turn ? time * form.turn : Math.sin(time * 0.35) * (form.sway ?? 0)) + pointer.sx * 0.28, 0);
  const s = (form.scale ?? 1) * (small ? (form.center ? 0.92 : form.kind === 1 ? 0.42 : 0.56) : 1);
  move.makeTranslation(small || form.center ? 0 : 1.45 + (form.x ?? 0), small && !form.center ? (form.kind === 1 ? 1.35 : 0.78) : 0, 0);
  target.copy(move).multiply(rot.makeRotationFromEuler(euler)).multiply(scale.makeScale(s, s, s));
};
const world = new THREE.Vector2();

const update = (state) => {
  const { time, dt, pos, pointer } = state;
  const i = Math.min(forms.length - 1, Math.floor(pos)), f = pos - i;
  const mixing = smooth(0.46, 0.98, f);
  // On arrival the first form condenses out of static by itself.
  if (introStart < 0 && forms[0] !== noise) introStart = time;
  if (introStart >= 0) intro = reduced ? 1 : smooth(0.5, 3.6, time - introStart);
  const opening = i === 0 && intro < 1;
  const A = opening ? noise : forms[i], B = opening ? forms[0] : forms[Math.min(forms.length - 1, i + 1)];
  uniforms.uA.value = A.pos; uniforms.uCA.value = A.col; uniforms.uKindA.value = A.kind;
  uniforms.uB.value = B.pos; uniforms.uCB.value = B.col; uniforms.uKindB.value = B.kind;
  uniforms.uMix.value = opening ? intro : mixing;
  pose(A, state, uniforms.uMatA.value); pose(B, state, uniforms.uMatB.value);
  uniforms.uTime.value = reduced ? 0 : time;

  hold = lerp(hold, pointer.down && !reduced ? 1 : 0, 1 - Math.exp(-dt * (pointer.down ? 1.6 : 3.4)));
  uniforms.uHold.value = hold;

  const hView = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z, wView = hView * camera.aspect;
  world.set(pointer.x * wView, pointer.y * hView);
  uniforms.uTrail.value.forEach((t) => { t.z *= Math.exp(-dt * 1.7); });
  if (!reduced && time - pointer.moved < 0.12 && time - trailAt > 0.035) {
    const slot = uniforms.uTrail.value.pop(); // the oldest becomes the newest
    slot.set(world.x, world.y, Math.min(0.9, 0.25 + pointer.speed), 0);
    uniforms.uTrail.value.unshift(slot);
    trailAt = time;
  }
  blastAge += dt;
  uniforms.uBlast.value.z = Math.max(0, 1.1 - blastAge * 0.9); uniforms.uBlast.value.w = blastAge * 3.2;

  const loose = Math.max(hold, Math.sin(Math.PI * uniforms.uMix.value));
  sound.call('mix', loose);
  const last = smooth(5.6, 6, pos);
  uniforms.uDim.value = lerp(phone() ? 0.75 : 0.9, 0.62, smooth(4.8, 5, pos) * (1 - last));
  camera.position.x = pointer.sx * 0.12; camera.position.y = pointer.sy * 0.08; camera.lookAt(0, 0, 0);

  const done = clamp((opening ? intro * 0.12 : 0.12 + (pos / (forms.length - 1)) * 0.88) - hold * 0.12);
  label.textContent = hold > 0.4 ? 'Adding noise' : `Step ${Math.round(done * 50)} of 50`;
  bar.style.transform = `scaleX(${done.toFixed(3)})`;
  renderer.render(scene, camera);
};

const { onPress } = run({
  update, sections, navLinks, renderer,
  resize: (w, h) => { camera.aspect = w / h; camera.updateProjectionMatrix(); uniforms.uSize.value = (h / 900) * renderer.getPixelRatio() * (phone() ? 2.7 : 3.1); },
});
onPress(() => { if (reduced) return; uniforms.uBlast.value.x = world.x; uniforms.uBlast.value.y = world.y; blastAge = 0; });

shapes.face(N, seed(2)).then((fill) => { forms[0] = { ...bake(fill), kind: 0, turn: 0, sway: 0.24, scale: 1 }; }).catch(() => { forms[0] = forms[1]; });

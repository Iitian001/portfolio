// One body of blocks that becomes everything on the page. Positions and speeds live
// in textures and are worked out on the graphics card, so every block can answer the pointer.
import * as THREE from 'three';

export const SHEET = 0, SLABS = 1, FLOW = 2, WORD = 3;
const side = (s) => `uniform sampler2D P${s}, E${s}; uniform int kind${s}; uniform vec4 dim${s}; uniform float relief${s};`; // dim: block w, h, d
const COMMON = `
  precision highp float; precision highp int; precision highp sampler2D;
  uniform ivec2 grid; uniform float prog, time; ${side('A')} ${side('B')}
  uniform vec4 slab[10]; uniform vec4 slabQ[10]; uniform sampler2D curves; uniform float swell[14]; uniform float rock; uniform vec4 turn; uniform float calm;
  float h1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
  float share(int id){ float n = float(grid.x * grid.y), o = h1(float(id)) * .34 + float(id) / n * .66, e = clamp(prog * 1.75 - o * .75, 0., 1.); return e * e * (3. - 2. * e); }
  vec3 spin(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(c * v.x + s * v.z, v.y, -s * v.x + c * v.z); }
  vec3 tip(vec3 v, float a){ float c = cos(a), s = sin(a); return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z); }
  // Where a block belongs: xyz, and its size in w. 'way' is yaw and pitch.
  vec4 home(int kind, vec4 P, vec4 E, float relief, out vec2 way){
    way = vec2(0.);
    if (E.z < -.5) return vec4(P.xyz, 0.);
    if (kind == ${SHEET}) return vec4(P.xy, P.z + E.w * relief + P.w * rock, 1.);
    if (kind == ${SLABS}) { int k = int(E.z + .5); vec4 q = slabQ[k]; vec3 v = P.xyz * q.x; v.z += E.w * relief * q.z; way = vec2(slab[k].w, q.y); return vec4(slab[k].xyz + spin(tip(v, q.y), slab[k].w), q.x); }
    if (kind == ${FLOW}) { int k = int(E.z + .5); float s = fract(E.x + time * (.035 + .02 * h1(E.x * 77.)) * (k > 11 ? 1.5 : 1.) * calm), sw = swell[k];
      float x = s * 63.; int i = int(x); vec4 a = texelFetch(curves, ivec2(i, k), 0), b = texelFetch(curves, ivec2(min(i + 1, 63), k), 0), c = mix(a, b, fract(x));
      float w = E.y + s * 9. + time * .5 * calm; vec3 t = normalize(b.xyz - a.xyz + 1e-5), u = normalize(cross(t, vec3(0., 0., 1.))), v = cross(t, u);
      way = vec2(0.); return vec4(c.xyz + (u * cos(w) + v * sin(w)) * E.w * c.w * (1. + sw * 1.6), smoothstep(0., .03, s) * smoothstep(1., .97, s) * (1. + sw * .55)); }
    way = turn.xy; return vec4(turn.zw * vec2(1.) + spin(tip(P.xyz, turn.y), turn.x).xy, spin(tip(P.xyz, turn.y), turn.x).z, 1.);
  }`;

const SIM = `${COMMON}
  uniform sampler2D pos, vel, wave; uniform float dt, wake; uniform vec3 eye; uniform vec2 view; uniform vec2 mouse, drag; uniform vec4 feel; // lift, push, swirl, scatter
  uniform float kick, reach, ripple, on, reset, paint, edge, cut; uniform vec4 shock[3]; uniform int pass;
  out vec4 result;
  vec3 curl(vec3 p){ return vec3(sin(p.y * 1.7 + time * .6) + cos(p.z * 1.3), sin(p.z * 1.5 - time * .5) + cos(p.x * 1.6), sin(p.x * 1.4 + time * .4) + cos(p.y * 1.8)); }
  void main(){
    ivec2 at = ivec2(gl_FragCoord.xy); int id = at.y * grid.x + at.x; vec4 p = texelFetch(pos, at, 0), v = texelFetch(vel, at, 0); vec2 wa, wb;
    vec4 eA = texelFetch(EA, at, 0), eB = texelFetch(EB, at, 0); float e = share(id), r = h1(float(id) + .5);
    vec4 A = home(kindA, texelFetch(PA, at, 0), eA, reliefA, wa), B = home(kindB, texelFetch(PB, at, 0), eB, reliefB, wb), T = mix(A, B, e); vec3 t = T.xyz;
    float air = sin(3.14159 * e); vec2 flat2 = eye.xy + (t.xy - eye.xy) * eye.z / max(.5, eye.z - t.z), uv = flat2 / view + .5; vec4 w = texture(wave, uv);
    vec2 d = flat2 - mouse; float l = length(d) + 1e-4, g = exp(-l * l / (reach * reach)) * on * (1. - air); vec2 o = d / l;
    if (pass == 1) {
      float goal = 0.; if (paint > .5) goal = smoothstep(.25, .5, w.b); if (cut > .5) goal = smoothstep(-.12, .12, edge - flat2.x + (r - .5) * .9);
      float flip = p.w - reset * step(.5, p.w); flip = clamp(flip, 0., 1.); flip += (goal * (1. - air) - flip) * min(1., dt * (5. + 5. * r));
      vec3 n = p.xyz + v.xyz * dt; bool far = (kindA == ${FLOW} && prog < .02 || kindB == ${FLOW} && prog > .98) && distance(n, t) > 1.8; if (far || wake > .5) n = t; result = vec4(n, flip); return;
    }
    // Under the pointer
    t.z += g * feel.x * (.75 + .5 * r) + w.r * ripple * (1. - air); t.xy += o * g * feel.y; t.xy += vec2(-o.y, o.x) * g * feel.z; vec3 rnd = vec3(h1(float(id) + 3.1), h1(float(id) + 7.7), h1(float(id) + 11.3)) - .5; t += (rnd * vec3(3.2, 3.2, 4.) + vec3(o * 1.1, 1.2)) * g * feel.w;
    t.z += sin(3.14159 * p.w) * (.35 + .4 * r);
    // In flight between two shapes
    t += (curl(t * .55) * .55 + rnd * 1.7 + vec3(0., 0., 2.1 * r)) * air * calm;
    float k = mix(62., 34., air) * (.8 + .4 * r), c = 2. * sqrt(k) * mix(.42, .7, air); if (calm < .5) { k = 200.; c = 28.; }
    vec3 a = (t - p.xyz) * k - v.xyz * c; float heat = 0.; a.xy += drag * g * 36. * kick * (1. - .6 * feel.w);
    for (int i = 0; i < 3; i++) { if (shock[i].w <= 0.) continue; vec2 q = flat2 - shock[i].xy; float ql = length(q) + 1e-4, s = exp(-pow((ql - shock[i].z * 7.5) * 1.5, 2.)) * exp(-shock[i].z * 1.1) * shock[i].w; a += vec3(q / ql * 26., 62. + 60. * rnd.z) * s; heat += s; }
    v.xyz += a * dt; v.xyz = clamp(v.xyz, vec3(-26.), vec3(26.));
    heat = clamp(heat + g * min(1., length(drag) * .22 + .25) + air * .55 + max(0., abs(w.r) - .03) * ripple * 1.2 + swell[int(clamp(eB.z, 0., 13.))] * float(kindB == ${FLOW}) * e, 0., 1.); v.w += (heat - v.w) * min(1., dt * (heat > v.w ? 14. : 2.4));
    if (wake > .5) v = vec4(0.); result = v;
  }`;

// Ripples and brush marks on the plane the pointer moves in
const WAVE = `precision highp float; uniform sampler2D last; uniform vec2 px; uniform vec2 aspect; uniform vec4 stroke; uniform float force, keep, clear, dt, brush; in vec2 v; out vec4 result;
  float seg(vec2 p, vec2 a, vec2 b){ vec2 q = b - a; float h = clamp(dot(p - a, q) / max(dot(q, q), 1e-6), 0., 1.); return length(p - a - q * h); }
  void main(){ vec4 c = texture(last, v); float s = texture(last, v + vec2(px.x, 0.)).r + texture(last, v - vec2(px.x, 0.)).r + texture(last, v + vec2(0., px.y)).r + texture(last, v - vec2(0., px.y)).r;
    float n = (s * .5 - c.g) * .982; float d = seg(v * aspect, stroke.xy * aspect, stroke.zw * aspect); n += force * exp(-d * d / .0042); 
    float b = max(c.b * keep, smoothstep(brush, brush * .45, d) * step(.0005, force + .0006)); result = vec4(clamp(n, -1.2, 1.2), c.r, b * (1. - clear), 1.); }`;

const DRAW_V = `${COMMON}
  uniform sampler2D pos, vel; uniform mat4 lightM; uniform vec4 frontA, frontB; uniform float axis;
  in vec3 position; in vec3 normal; uniform mat4 viewProj; flat out vec4 eA, eB; flat out float mixE, heat, loose, seed; out vec3 vN, vW, vL; out vec2 q; flat out int face; out vec4 vS;
  vec3 rot(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
  void main(){
    int id = gl_InstanceID; ivec2 at = ivec2(id % grid.x, id / grid.x); vec4 p = texelFetch(pos, at, 0), v = texelFetch(vel, at, 0); eA = texelFetch(EA, at, 0); eB = texelFetch(EB, at, 0); mixE = share(id); vec2 wa, wb; vec4 A = home(kindA, texelFetch(PA, at, 0), eA, reliefA, wa), B = home(kindB, texelFetch(PB, at, 0), eB, reliefB, wb);
    seed = h1(float(id)); float air = sin(3.14159 * mixE); vec3 size = mix(dimA.xyz * A.w, dimB.xyz * B.w, mixE); size *= 1. - .25 * air;
    vec3 n = normal, x = position * size; vec2 way = mix(wa, wb, mixE); float sp = length(v.xyz);
    float a = 3.14159 * p.w; x = spin(x, a); n = spin(n, a);
    vec3 ax = normalize(vec3(-v.y, v.x, .35 * (seed - .5)) + 1e-4); float tilt = min(max(0., sp - .22) * .17, 1.5); x = rot(x, ax, tilt); n = rot(n, ax, tilt);
    vec3 rx = normalize(vec3(h1(seed * 9.) - .5, h1(seed * 5.) - .5, h1(seed * 3.) - .5)); float tw = mixE * 6.28318 * floor(1. + seed * 2.) * calm; x = rot(x, rx, tw); n = rot(n, rx, tw);
    x = spin(tip(x, way.y), way.x); n = spin(tip(n, way.y), way.x);
    vW = p.xyz + x; vN = n; vL = position; heat = v.w; loose = smoothstep(.05, .75, tilt * 2.4 + air * 2. + v.w * 1.1 + sin(a) + (kindA == 3 || kindB == 3 && mixE > .5 || kindA == 2 ? .55 : 0.));
    face = normal.z > .5 ? 0 : normal.z < -.5 ? 1 : 2; q = position.xy + .5; if (face == 1) q.x = 1. - q.x; vS = lightM * vec4(vW, 1.);
    gl_Position = viewProj * vec4(vW, 1.);
  }`;

const DRAW_F = `precision highp float; precision highp int; precision highp sampler2D;
  uniform sampler2D atlasA, atlasB, shadow; uniform vec4 tileA[10], tileB[10]; uniform vec2 cellA, cellB; uniform ivec2 showA, showB; uniform int kindA, kindB; uniform vec3 inkA, inkB, tone[14], sideA, sideB; uniform vec3 eye, key; uniform float dark, foil, time; uniform vec3 lamp; uniform float swell[14]; uniform float faint;
  flat in vec4 eA, eB; flat in float mixE, heat, loose, seed; in vec3 vN, vW, vL; in vec2 q; flat in int face; in vec4 vS; out vec4 result;
  vec3 pick(sampler2D m, vec4 tile, vec2 uv){ return textureLod(m, tile.xy + clamp(uv, .001, .999) * tile.zw, 0.).rgb; }
  vec4 skin(sampler2D m, vec4 tiles[10], ivec2 show, int kind, vec2 cell, vec4 E, vec3 ink, vec3 edge){
    if (kind == 2) { int k = int(E.z + .5); return vec4(tone[k] * (.75 + .5 * seed) * (1. - faint * .82 * (1. - swell[k])), .5 * swell[k]); }
    if (kind == 3) return vec4(face == 2 ? edge : ink * (.96 + .08 * seed), 0.);
    int f = kind == 1 ? int(E.z + .5) : (face == 1 ? show.y : show.x); vec2 uv = E.xy + (face == 2 ? vec2(.5) : q) * cell; vec4 t = tiles[clamp(f, 0, 9)];
    // Mipmap level from the true size on screen, since every block has its own edges
    vec2 g = fwidth(uv) * t.zw * vec2(textureSize(m, 0)); vec3 c = textureLod(m, t.xy + clamp(uv, .001, .999) * t.zw, face == 2 ? 1. : max(0., log2(max(g.x, g.y)) - .35)).rgb;
    float glow = 0.; if (kind == 0 && show.y != show.x && dark > 0. && face == 0) { vec3 h = pick(m, tiles[show.y], uv); glow = h.g * dark; }
    if (face == 2) c = mix(c * .8, edge, .35); return vec4(c, glow); }
  vec3 studio(vec3 d){ float a = smoothstep(.12, .0, abs(d.x + .55) - .16) * smoothstep(.1, .0, abs(d.y - .25) - .5), b = smoothstep(.1, .0, abs(d.y - .78) - .1), c = smoothstep(.2, 0., abs(d.x - .8) - .06); return vec3(1.) * (a * 1.5 + b * 1.9 + c * .9) + .06; }
  float lit(vec3 n){ vec3 s = vS.xyz / vS.w * .5 + .5; if (s.x < 0. || s.y < 0. || s.x > 1. || s.y > 1.) return 1.; float b = .0035 + .006 * (1. - abs(dot(n, key))), o = 0.; vec2 px = 1.3 / vec2(textureSize(shadow, 0)); float r = fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.2))) * 43758.5) * 6.283; for (int i = 0; i < 5; i++) { float a = r + float(i) * 2.4; vec2 u = vec2(cos(a), sin(a)) * sqrt(float(i) + .4) * px; o += step(s.z - b, texture(shadow, s.xy + u).r); } return o / 5.; }
  void main(){
    vec4 c = vec4(0.); float m = smoothstep(.38, .62, mixE); if (m < 1.) c += skin(atlasA, tileA, showA, kindA, cellA, eA, inkA, sideA) * (1. - m); if (m > 0.) c += skin(atlasB, tileB, showB, kindB, cellB, eB, inkB, sideB) * m;
    vec3 n = normalize(vN), v = normalize(eye - vW), l = vL; 
    // Edges are invisible while a surface is at rest, so it reads as one print
    vec2 k = face == 2 ? (abs(l.x) > .499 ? l.yz : l.xz) : l.xy; vec2 e = smoothstep(vec2(.40), vec2(.5), abs(k)) * loose; n = normalize(n + (vec3(dFdx(vW)) * 0.) ); float rim = max(e.x, e.y);
    float s = lit(n), nl = max(0., dot(n, key)) / key.z, d = mix(.34, 1., min(1.12, nl) * s); vec3 col = c.rgb * d * (1. - .22 * rim);
    vec3 r = reflect(-v, n); float fr = .035 + .75 * pow(1. - max(0., dot(n, v)), 4.); col += studio(r) * fr * (.25 + .75 * s) * (.12 + .88 * loose) * .9; col += c.rgb * rim * .35 + rim * .08 * s;
    col += c.rgb * heat * heat * (face == 2 ? 1.5 : .12);
    if (foil > 0.) { float a = dot(r, vec3(3.1, 4.7, 1.3)) + (vL.x + eB.x + eA.x) * 2.; vec3 rb = .5 + .5 * cos(6.283 * (a + vec3(0., .33, .67))); float band = pow(.5 + .5 * sin(a * 9.), 3.); col = mix(col, col * (.62 + .5 * rb), foil * .8) + rb * band * foil * .3 * loose; }
    if (dark > 0.) { vec3 to = lamp - vW; float dd = dot(to, to); float pt = max(0., dot(n, normalize(to))) * 3.4 / (1. + dd * dd * .32); col = mix(col, c.rgb * (vec3(.012, .016, .04) + pt * vec3(1., .86, .66)), dark) + vec3(.35, 1.5, .8) * c.a * 1.6 * dark; } else col += c.rgb * c.a;
    result = vec4(col, 1.);
  }`;

export function makeSwarm(gl, GX, GY) {
  const N = GX * GY, float = gl.extensions.has('EXT_color_buffer_float') ? THREE.FloatType : THREE.HalfFloatType;
  const rt = (w, h, type = float, filter = THREE.NearestFilter) => new THREE.WebGLRenderTarget(w, h, { type, format: THREE.RGBAFormat, minFilter: filter, magFilter: filter, depthBuffer: false, generateMipmaps: false });
  let p0 = rt(GX, GY), p1 = rt(GX, GY), v0 = rt(GX, GY), v1 = rt(GX, GY), w0, w1;
  const uni = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { value: v }])), V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4());
  const shared = uni({ grid: [GX, GY], prog: 0, time: 0, slab: V4(10), slabQ: V4(10), curves: null, swell: new Float32Array(14), rock: 0, turn: new THREE.Vector4(), calm: 1, eye: new THREE.Vector3(0, 0, 10) });
  shared.grid.value = new THREE.Vector2(GX, GY);
  for (const s of 'AB') Object.assign(shared, uni({ [`P${s}`]: null, [`E${s}`]: null, [`kind${s}`]: 0, [`dim${s}`]: new THREE.Vector4(), [`relief${s}`]: 0 }));
  const sim = uni({ pos: null, vel: null, wave: null, dt: 0.016, wake: 1, view: new THREE.Vector2(1, 1), mouse: new THREE.Vector2(99, 99), drag: new THREE.Vector2(), feel: new THREE.Vector4(), reach: 1, kick: 1, ripple: 1, on: 0, reset: 0, paint: 0, edge: 0, cut: 0, shock: V4(3), pass: 0 }), wav = uni({ last: null, px: new THREE.Vector2(), aspect: new THREE.Vector2(1, 1), stroke: new THREE.Vector4(9, 9, 9, 9), force: 0, keep: 0.97, clear: 0, dt: 0, brush: 0.1 });
  const flat = 'in vec3 position; in vec2 uv; out vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const raw = (o) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, ...o });
  const simMat = raw({ vertexShader: flat, fragmentShader: SIM, uniforms: { ...shared, ...sim }, depthTest: false, depthWrite: false }), waveMat = raw({ vertexShader: flat, fragmentShader: WAVE, uniforms: wav, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), simMat), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad); const run = (mat, target) => { quad.material = mat; gl.setRenderTarget(target); gl.render(qs, qc); };

  const key = new THREE.Vector3(-0.42, 0.62, 1).normalize(), shadowRT = new THREE.WebGLRenderTarget(1536, 1536, { depthTexture: new THREE.DepthTexture(1536, 1536, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const sun = new THREE.OrthographicCamera(-7, 7, 4.6, -4.6, 1, 30), bias = new THREE.Matrix4(), draw = uni({ pos: null, vel: null, lightM: new THREE.Matrix4(), viewProj: new THREE.Matrix4(), atlasA: null, atlasB: null, shadow: shadowRT.depthTexture, tileA: V4(10), tileB: V4(10), cellA: new THREE.Vector2(), cellB: new THREE.Vector2(), showA: new THREE.Vector2(), showB: new THREE.Vector2(), inkA: new THREE.Color(), inkB: new THREE.Color(), sideA: new THREE.Color(), sideB: new THREE.Color(), tone: Array.from({ length: 14 }, () => new THREE.Color(1, 1, 1)), key, dark: 0, foil: 0, lamp: new THREE.Vector3(), faint: 0 });
  const box = new THREE.BoxGeometry(1, 1, 1), geo = new THREE.InstancedBufferGeometry(); geo.index = box.index; geo.setAttribute('position', box.attributes.position); geo.setAttribute('normal', box.attributes.normal); geo.instanceCount = N;
  const mat = raw({ vertexShader: DRAW_V, fragmentShader: DRAW_F, uniforms: { ...shared, ...draw } }), depthMat = raw({ vertexShader: DRAW_V, fragmentShader: 'precision mediump float; out vec4 r; void main(){ r = vec4(1.); }', uniforms: { ...shared, ...draw, viewProj: { value: new THREE.Matrix4() }, shadow: { value: null } } });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; const shadowScene = new THREE.Scene(), ghost = new THREE.Mesh(geo, depthMat); ghost.frustumCulled = false; shadowScene.add(ghost);
  // The studio wall behind, which catches the shadows
  const wallU = { ...uni({ bg: new THREE.Color(), view: new THREE.Vector2(1, 1) }), lightM: draw.lightM, shadow: draw.shadow, dark: draw.dark, lamp: draw.lamp, eye: shared.eye };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), raw({ uniforms: wallU, vertexShader: 'in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix, lightM; out vec3 w; out vec4 s; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; s = lightM * p; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D shadow; uniform vec3 bg, lamp; uniform float dark; in vec3 w; in vec4 s; out vec4 r;
    void main(){ vec3 u = s.xyz / s.w * .5 + .5; float o = 1.; if (u.x > 0. && u.y > 0. && u.x < 1. && u.y < 1.) { o = 0.; float a = fract(sin(dot(gl_FragCoord.xy, vec2(12.98, 78.2))) * 43758.5) * 6.283; for (int i = 0; i < 12; i++) { float t = a + float(i) * 2.4; o += step(u.z - .004, texture(shadow, u.xy + vec2(cos(t), sin(t)) * sqrt(float(i) + .3) * .0052).r); } o /= 12.; }
      float f = 1.06 - .012 * dot(w.xy, w.xy) * .35; vec3 c = bg * mix(.5, 1., o) * f; float d = distance(w, lamp); r = vec4(mix(c, bg * .03 + bg * vec3(1., .86, .66) * .5 / (1. + d * d * .5), dark), 1.); }` })); wall.position.z = -2.6;
  const api = {
    N, GX, GY, mesh, wall, shared, sim, draw, wav, wallU, key, wake: () => { sim.wake.value = 1; },
    resize(aspect) { w0?.dispose(); w1?.dispose(); const h = aspect > 1 ? 120 : 200, w = Math.round(h * aspect); w0 = rt(w, h, THREE.HalfFloatType, THREE.LinearFilter); w1 = rt(w, h, THREE.HalfFloatType, THREE.LinearFilter); wav.px.value.set(1 / w, 1 / h); wav.aspect.value.set(aspect, 1).multiplyScalar(aspect > 1 ? 1 : 1 / Math.max(aspect, 0.45) * 0.6); for (const t of [w0, w1]) { gl.setRenderTarget(t); gl.clearColor(); } const r = Math.max(4.4, 4.4 * aspect * 0.86); sun.left = -r; sun.right = r; sun.updateProjectionMatrix(); },
    simulate(dt) {
      const steps = dt > 0.022 ? 2 : 1; sim.dt.value = Math.min(dt, 0.045) / steps; gl.autoClear = false;
      for (let i = 0; i < steps; i++) {
        wav.last.value = w0.texture; run(waveMat, w1); [w0, w1] = [w1, w0]; wav.clear.value = 0; sim.wave.value = w0.texture;
        sim.pos.value = p0.texture; sim.vel.value = v0.texture; sim.pass.value = 0; run(simMat, v1); [v0, v1] = [v1, v0]; sim.vel.value = v0.texture; sim.pass.value = 1; run(simMat, p1); [p0, p1] = [p1, p0]; sim.wake.value = 0; sim.reset.value = 0;
      }
      draw.pos.value = p0.texture; draw.vel.value = v0.texture; gl.autoClear = true;
    },
    shade() { sun.position.copy(key).multiplyScalar(15); sun.lookAt(0, 0, 0); sun.updateMatrixWorld(); bias.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse); draw.lightM.value.copy(bias); depthMat.uniforms.viewProj.value.copy(bias); gl.setRenderTarget(shadowRT); gl.clear(); gl.render(shadowScene, sun); },
    aim(cam) { draw.viewProj.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); shared.eye.value.copy(cam.position); },
  };
  return api;
}
export const table = (GX, GY) => { const a = new Float32Array(GX * GY * 4), t = new THREE.DataTexture(a, GX, GY, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };

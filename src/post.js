// Final picture: light bleed from the frame's own mipmaps, a film curve, grain and a vignette.
import * as THREE from 'three';

export function buildPost() {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { t: { value: rt.texture }, size: { value: new THREE.Vector2() }, time: { value: 0 }, fade: { value: 1 }, rush: { value: 0 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 size; uniform float time, fade, rush; varying vec2 v;
      vec4 w4(float x){ float a = 1. - x; return vec4(a * a * a, 4. - 6. * x * x + 3. * x * x * x, 4. - 6. * a * a + 3. * a * a * a, x * x * x) / 6.; }
      vec3 soft(vec2 u, float l){ vec2 s = max(vec2(1.), floor(size / exp2(l))), p = u * s - .5, f = fract(p); p -= f; vec4 x = w4(f.x), y = w4(f.y); vec2 gx = vec2(x.x + x.y, x.z + x.w), gy = vec2(y.x + y.y, y.z + y.w), hx = vec2(-.5 + x.y / gx.x, 1.5 + x.w / gx.y) + p.x, hy = vec2(-.5 + y.y / gy.x, 1.5 + y.w / gy.y) + p.y;
        return (textureLod(t, (vec2(hx.x, hy.x) + .0) / s + .5 / s, l).rgb * gx.x + textureLod(t, vec2(hx.y, hy.x) / s + .5 / s, l).rgb * gx.y) * gy.x + (textureLod(t, vec2(hx.x, hy.y) / s + .5 / s, l).rgb * gx.x + textureLod(t, vec2(hx.y, hy.y) / s + .5 / s, l).rgb * gx.y) * gy.y; }
      float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
      void main(){
        vec2 d = v - .5; float k = rush * .012; vec3 c = vec3(texture2D(t, v - d * k).r, texture2D(t, v).g, texture2D(t, v + d * k).b);
        vec3 b = soft(v, 3.) * .3 + soft(v, 4.6) * .34 + soft(v, 6.2) * .36; c = c * .9 + b * .2;
        c *= 1. - dot(d, d) * .55;
        // Colours that burn out go white, the way a camera sees neon
        float m = max(c.r, max(c.g, c.b)), over = smoothstep(.9, 5., m); c = mix(c, vec3(m), over * .75);
        vec3 h = max(vec3(0.), c - .62); c = min(c, vec3(.62)) + .38 * (1. - exp(-h / .38 * .9));
        c = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c));
        gl_FragColor = vec4((c + (rnd(gl_FragCoord.xy) - .5) * .022) * fade, 1.);
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), sc = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; sc.add(quad);
  return { rt, u: mat.uniforms, resize(w, h) { rt.setSize(w, h); mat.uniforms.size.value.set(w, h); }, render(gl) { gl.setRenderTarget(null); gl.render(sc, cam); } };
}

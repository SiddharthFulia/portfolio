// The way from the scene to the screen, like film: the scene in high dynamic
// range with smooth edges, a bloom that only glints reach, ACES tone curve, a
// little grain. The page's background is mixed in here, so its colour is exactly
// the one of the site, and the blurred outline of the card is its soft shadow.
import { BufferGeometry, Color, Float32BufferAttribute, HalfFloatType, LinearFilter, Mesh, NoBlending, OrthographicCamera, Scene, ShaderMaterial, Vector2, WebGLRenderTarget } from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const MIPS = 5;

// Only light brighter than white goes on. Alpha carries the outline along.
const BRIGHT = `uniform sampler2D uMap; varying vec2 vUv;
void main() { vec4 c = texture2D(uMap, vUv); c.rgb = min(c.rgb, vec3(24.0)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c.rgb * max(0.0, l - 1.25) / max(l, 0.001), min(c.a, 1.0)); }`;
const DOWN = `uniform sampler2D uMap; uniform vec2 uTexel; varying vec2 vUv;
void main() { vec4 s = texture2D(uMap, vUv) * 4.0;
  s += texture2D(uMap, vUv + uTexel) + texture2D(uMap, vUv - uTexel) + texture2D(uMap, vUv + uTexel * vec2(1.0, -1.0)) + texture2D(uMap, vUv + uTexel * vec2(-1.0, 1.0));
  gl_FragColor = s / 8.0; }`;
const UP = `uniform sampler2D uMap, uWide; uniform vec2 uTexel; varying vec2 vUv;
void main() { vec4 s = vec4(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) s += texture2D(uWide, vUv + uTexel * vec2(float(x), float(y))) * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
  s /= 16.0; vec4 own = texture2D(uMap, vUv); gl_FragColor = vec4(own.rgb + s.rgb * 0.85, mix(own.a, s.a, 0.75)); }`;

const DEVELOP = `uniform sampler2D uMap, uGlow; uniform vec3 uPaper, uPool, uInk; uniform vec2 uSize, uAt; uniform float uBloom, uShade, uGrain, uSeed, uWipe, uPx, uCut;
varying vec2 vUv;
vec3 aces(vec3 v) { // Stephen Hill's fit
  const mat3 a = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
  const mat3 b = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  v = a * v; v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); return clamp(b * v, 0.0, 1.0);
}
vec3 srgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
float line(vec2 p, float cell, float px) { vec2 g = abs(fract(p / cell + 0.5) - 0.5) * cell; return 1.0 - smoothstep(px * 0.5, px * 1.1, min(g.x, g.y)); }
void main() {
  vec4 c = texture2D(uMap, vUv);
  c.a = min(c.a, 1.0); // glass is added on top, its alpha too
  vec4 glow = uBloom > 0.0 ? texture2D(uGlow, vUv) : vec4(0.0);
  vec2 off = (vUv - uAt) * vec2(uSize.x / uSize.y, 1.0);
  vec3 paper = uPaper + uPool * exp(-dot(off, off) * 3.6);
  if (uShade > 0.0) paper *= 1.0 - uShade * texture2D(uGlow, vUv + vec2(-0.004, 0.03)).a;
  vec2 mm = (vUv - uAt) * uSize;
  if (vUv.x < uWipe) paper = mix(uPaper, uInk, max(line(mm, 24.0, 1.0 / uPx) * 0.10, line(mm, 120.0, 1.0 / uPx) * 0.17));
  // the drawing keeps its ink as it is, only the photograph is developed
  vec3 own = vUv.x < uWipe ? c.rgb : srgb(aces((c.rgb + glow.rgb * uBloom) * 1.05));
  vec3 col = own + paper * (1.0 - c.a);
  float seam = step(0.001, uWipe) * step(uWipe, 0.999);
  col += uInk * seam * exp(-abs(vUv.x - uWipe) * uSize.x * 0.35) * 0.9;
  float grain = fract(sin(dot(gl_FragCoord.xy + uSeed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  col += grain * uGrain * (0.4 + 1.2 * c.a);
  gl_FragColor = vec4(col, 1.0);
  if (uCut > 0.5) { // cut out, for the still pictures
    float a = clamp(max(c.a, max(own.r, max(own.g, own.b))), 0.0, 1.0);
    gl_FragColor = vec4(own / max(a, 0.001), a);
  }
}`;

export function createFilm(renderer) {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new Scene();
  const sheet = new BufferGeometry();
  sheet.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  sheet.setAttribute('uv', new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const screen = new Mesh(sheet);
  screen.frustumCulled = false;
  scene.add(screen);

  const pass = (fragmentShader, uniforms) => new ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
  const map = () => ({ value: null });
  const bright = pass(BRIGHT, { uMap: map() });
  const down = pass(DOWN, { uMap: map(), uTexel: { value: new Vector2() } });
  const up = pass(UP, { uMap: map(), uWide: map(), uTexel: { value: new Vector2() } });
  const develop = pass(DEVELOP, {
    uMap: map(), uGlow: map(), uPaper: { value: new Color() }, uPool: { value: new Color() }, uInk: { value: new Color() }, uSize: { value: new Vector2() }, uAt: { value: new Vector2(0.5, 0.5) },
    uBloom: { value: 0.5 }, uShade: { value: 0 }, uGrain: { value: 0.03 }, uSeed: { value: 0 }, uWipe: { value: 0 }, uPx: { value: 1 }, uCut: { value: 0 },
  });
  const target = (samples = 0) => new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, samples, depthBuffer: samples > 0 });
  const shot = target(4);
  const small = Array.from({ length: MIPS }, () => target()), wide = Array.from({ length: MIPS - 1 }, () => target());
  const look = develop.uniforms;

  const run = (material, to) => {
    screen.material = material;
    renderer.setRenderTarget(to);
    renderer.render(scene, camera);
  };

  return {
    shot, look,
    passes: [bright, down, up, develop],
    size(w, h, ratio) {
      const W = Math.round(w * ratio), H = Math.round(h * ratio);
      shot.setSize(W, H);
      [...small, ...wide].forEach((t, i) => { const k = 2 ** ((i % MIPS) + 1); t.setSize(Math.max(2, Math.round(W / k)), Math.max(2, Math.round(H / k))); });
      look.uSize.value.set(w, h);
      look.uPx.value = ratio;
    },
    /** Takes the picture in `shot` to the screen, or to `to`. */
    develop(to = null) {
      look.uMap.value = shot.texture;
      if (look.uBloom.value > 0 || look.uShade.value > 0) {
        bright.uniforms.uMap.value = shot.texture;
        run(bright, small[0]);
        for (let i = 1; i < MIPS; i++) {
          down.uniforms.uMap.value = small[i - 1].texture;
          down.uniforms.uTexel.value.set(1 / small[i - 1].width, 1 / small[i - 1].height);
          run(down, small[i]);
        }
        for (let i = MIPS - 2; i >= 0; i--) {
          const from = i === MIPS - 2 ? small[MIPS - 1] : wide[i + 1];
          up.uniforms.uMap.value = small[i].texture;
          up.uniforms.uWide.value = from.texture;
          up.uniforms.uTexel.value.set(1 / from.width, 1 / from.height);
          run(up, wide[i]);
        }
        look.uGlow.value = wide[0].texture;
      }
      run(develop, to);
    },
    dispose() {
      [shot, ...small, ...wide].forEach((t) => t.dispose());
      [bright, down, up, develop].forEach((m) => m.dispose());
      sheet.dispose();
    },
  };
}

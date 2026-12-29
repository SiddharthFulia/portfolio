// Pictures for the open source cards on /projects.
//
//   node scripts/repo-cards.mjs                                  all
//   node scripts/repo-cards.mjs groq-llm-router splat-trimmer    some
//   REPOS=<folder> PYTHON=<python> FFMPEG=<path> FFPROBE=<path>  where things are
//   STILLS=1 ...       skip the hover clips
//   MASTERS=<dir> ...  also keep full-size PNGs there
//   WORK=<dir> ...     keep the film and the tools' results between runs
//
// Every picture is a miniature in the same small studio: one soft key light from
// the upper left, a dark sweep, and the colour of the group coming back from the
// right. Where the tool can run here its real result is in the picture (see
// TOOLS); the film those tools work on is a paper film rendered by this script
// too (see FILM). The rest are models of what the code does.
//
// Writes public/cards/repos/<name>-400.webp, <name>-800.webp and <name>.webm.
// REPOS holds checkouts of the repositories (default ../github, next to this
// one). PYTHON needs numpy, opencv, pydantic, typer, rich, httpx and librosa.
// vfx-grain-lavfi is a set of shell scripts, so bash has to be on the PATH.
// Nothing is installed and no tool goes to the network; the page itself loads
// the site's fonts.
//
// The upper half of this file runs in the browser, the lower half in Node.

import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// ── Helpers ─────────────────────────────────────────────────────────────────

const HUES = { AI: '#f6b23c', Video: '#a78bfa', '3D': '#34d399', Frontend: '#f472b6' }
const PAPER = '#efe8da'
const GRAPHITE = '#34343f'
const ROSE = '#f43f5e'
const TAU = Math.PI * 2
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, k) => a + (b - a) * k
const smooth = (k) => { k = clamp(k); return k * k * k * (k * (k * 6 - 15) + 10) }
// 0 before a, 1 after b, eased between
const seg = (t, a, b) => smooth((t - a) / (b - a))
const lin = (t, a, b) => clamp((t - a) / (b - a))
const outBack = (k, s = 1.7) => { k = clamp(k) - 1; return 1 + (s + 1) * k * k * k + s * k * k }
// Away at a..b and home again at c..d, so a clip ends where it began
const there = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d))

const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, envMapIntensity: 0.5, ...o })
const glow = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })
const mesh = (geo, m, shadow = true) => { const o = new THREE.Mesh(geo, Array.isArray(m) ? m : typeof m === 'string' ? mat(m) : m); o.castShadow = shadow; o.receiveShadow = true; return o }
const at = (o, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o }
const group = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat()); return g }
const box = (w, h, d, m, r = 0.04) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m)
const ball = (r, m, n = 48) => mesh(new THREE.SphereGeometry(r, n, n / 2), m)
const cyl = (r1, r2, h, m, n = 64) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), m)
const tube = (points, r, m, n = 80) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), n, r, 14), m)
const lathe = (pts, m, n = 72) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n), m)
const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s }
const cut = (shape, depth, m, bevel = 0) => mesh(new THREE.ExtrudeGeometry(shape, { depth, curveSegments: 24, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }), m)

const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c }
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t }
const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`no image ${src}`)); i.src = src })
const picture = async (src) => texture(await image(src).then((i) => canvas(i.width, i.height, (x) => x.drawImage(i, 0, 0))))
// A flat plate with a drawing on it; w and h in scene units
const decal = (w, h, draw, o = {}, res = 256) => {
  const map = draw.isTexture ? draw : texture(canvas(Math.round(w * res), Math.round(h * res), draw))
  const m = mesh(new THREE.PlaneGeometry(w, h), mat('#ffffff', { map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, ...o }), false)
  return m
}
const words = (text, size, color, font = '700 {}px Geist, Segoe UI, sans-serif') => (x, w, h) => {
  x.font = font.replace('{}', size); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'
  x.fillText(text, w / 2, h / 2 + size * 0.04)
}

// ── The studio ──────────────────────────────────────────────────────────────
// A frame is the mean of many plain renders, each with its own point on the key
// light, on the sky, on the lens and in time. That gives soft shadows, contact
// shading, depth of field and motion blur without any effects on top.

const KEY = V(-5.5, 8.5, 6.5).normalize()
const BACK = V(6, 2.6, -4).normalize()
const OUT = `
  uniform sampler2D sum; uniform float n, vig; varying vec2 v;
  vec3 tone(vec3 c) {
    float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o;
    float p = max(c.r, max(c.g, c.b)); if (p < .76) return c;
    float q = 1. - .0576 / (p + .24 - .76); c *= q / p;
    return mix(c, vec3(q), 1. - 1. / (.15 * (p - q) + 1.));
  }
  void main() {
    vec2 d = v - .5;
    vec3 c = tone(texture2D(sum, v).rgb / n * (1. - vig * smoothstep(.18, .62, dot(d, d) * 1.5)));
    c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
    float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    gl_FragColor = vec4(c + (g - .5) / 255., 1.);
  }`

const gl = {}
function setup() {
  if (gl.renderer) return gl
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.autoClear = false
  renderer.localClippingEnabled = true
  const quad = (fragmentShader, uniforms, o = {}) => {
    const s = new THREE.Scene()
    s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0., 1.); }', depthTest: false, depthWrite: false, ...o })))
    return { s, u: uniforms }
  }
  gl.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  gl.add = quad('uniform sampler2D one; varying vec2 v; void main() { gl_FragColor = vec4(min(texture2D(one, v).rgb, vec3(24.)), 1.); }', { one: { value: null } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true })
  gl.out = quad(OUT, { sum: { value: null }, n: { value: 1 }, vig: { value: 0 } })
  gl.renderer = renderer
  return gl
}

// Two softboxes and a strip in a dark room, for the reflections
function reflections(hue) {
  const room = new THREE.Scene()
  room.background = new THREE.Color('#08080b')
  const lamp = (w, h, p, color, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(color, k)); m.material.side = THREE.DoubleSide; m.position.copy(p); m.lookAt(0, 0, 0); room.add(m) }
  lamp(7, 5, V(-6, 8, 5), '#fff4e4', 9)
  lamp(2, 9, V(9, 3, -3), hue, 7)
  lamp(9, 1.2, V(0, 9, -6), '#dfe4ff', 3)
  const pm = new THREE.PMREMGenerator(gl.renderer)
  const env = pm.fromScene(room, 0.02).texture
  pm.dispose()
  return env
}

class Studio {
  constructor({ hue = '#ffffff', eye = [0, 3, 9], look = [0, 1, 0], fov = 26, focus = null, lens = 0.05, sweep = true, back = -5, key = 4.3, sky = 1.75, bounce = 1.5, size = 6, softness = 0.13, vignette = 0.5, span = 0.4 }) {
    setup()
    Object.assign(this, { eye: V(...eye), look: V(...look), focus, lens, key, sky, bounce, softness, vignette, span })
    this.hue = new THREE.Color(hue)
    this.scene = new THREE.Scene()
    this.scene.environment = reflections(hue)
    this.camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.1, 120)
    this.lamp = (map) => {
      const l = new THREE.DirectionalLight('#ffffff', 1)
      l.castShadow = true
      l.shadow.mapSize.set(map, map)
      Object.assign(l.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 40 })
      l.shadow.bias = -0.0004
      l.shadow.normalBias = 0.012
      this.scene.add(l, l.target)
      return l
    }
    this.keyLamp = this.lamp(2048)
    this.skyLamp = this.lamp(1024)
    if (sweep) {
      const g = new THREE.PlaneGeometry(80, 40, 1, 160)
      const p = g.attributes.position
      const R = 3
      for (let i = 0; i < p.count; i++) {
        const s = p.getY(i) + 14 // along the paper, from the front to the top
        const a = clamp((s - (14 - back)) / R, 0, Math.PI / 2)
        const flat = Math.min(s, 14 - back)
        const up = Math.max(0, s - (14 - back) - (R * Math.PI) / 2)
        p.setXYZ(i, p.getX(i), R * (1 - Math.cos(a)) + up, 14 - flat - R * Math.sin(a))
      }
      g.computeVertexNormals()
      const paper = new THREE.Color('#25252d').lerp(new THREE.Color(hue), hue === HUES.AI ? 0.026 : 0.045)
      const m = mesh(g, mat(paper, { roughness: 0.95, envMapIntensity: 0.12, side: THREE.DoubleSide }), false)
      this.scene.add(m)
    }
  }

  add(...o) { this.scene.add(...o.flat()); return o[0] }

  // The light that comes from a direction of the room
  room(d) {
    const up = 0.5 + 0.5 * d.y
    const warm = Math.max(0, d.dot(KEY))
    const c = new THREE.Color(0.62, 0.66, 0.8).multiplyScalar(0.5 * up + 0.5 * warm)
    const b = clamp((d.dot(BACK) - 0.25) / 0.6)
    return c.add(this.hue.clone().multiplyScalar(2.6 * b * b * this.bounce))
  }

  render(update, t, w, h, n) {
    const { renderer, add, out, cam } = gl
    if (gl.w !== w || gl.h !== h) {
      gl.one?.dispose(); gl.sum?.dispose()
      gl.one = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType })
      gl.sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, depthBuffer: false })
      renderer.setSize(w, h, false)
      Object.assign(gl, { w, h })
    }
    renderer.setRenderTarget(gl.sum); renderer.setClearColor(0, 1); renderer.clear()
    const f = (x) => x - Math.floor(x)
    const { camera } = this
    const fwd = V(0, 0, 0), right = V(0, 0, 0), up = V(0, 0, 0), d = V(0, 0, 0)
    for (let i = 0; i < n; i++) {
      const k = i + 0.5
      const u = [0.7548776662, 0.5698402910, 0.8191725134, 0.6710436067, 0.5497004779, 0.8566748838, 0.7338918566, 0.6287067210, 0.5386, 0.4614].map((a, j) => f(0.5 + a * k + j * 0.137))
      const time = f(k * 0.6180339887)
      update?.(t + (time - 0.5) * this.span * this.step, k)
      // camera: a point on the lens, sharp at the focus distance
      const eye = this.eyeNow || this.eye
      camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(this.look); camera.updateMatrixWorld()
      camera.matrixWorld.extractBasis(right, up, fwd)
      const r = this.lens * Math.sqrt(u[0]), a = TAU * u[1]
      const lx = r * Math.cos(a), ly = r * Math.sin(a)
      camera.position.addScaledVector(right, lx).addScaledVector(up, ly); camera.updateMatrixWorld()
      camera.updateProjectionMatrix()
      const dist = this.focus ? V(...this.focus).sub(eye).dot(fwd) * -1 : this.look.distanceTo(eye)
      const e = camera.projectionMatrix.elements
      e[8] += -e[0] * lx / dist + (2 * (u[2] - 0.5) * 1.3) / w
      e[9] += -e[5] * ly / dist + (2 * (u[3] - 0.5) * 1.3) / h
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      // key light: a point on a round lamp
      const side = V(0, 1, 0).cross(KEY).normalize(), top = KEY.clone().cross(side)
      const kr = this.softness * Math.sqrt(u[4]), ka = TAU * u[5]
      d.copy(KEY).addScaledVector(side, kr * Math.cos(ka)).addScaledVector(top, kr * Math.sin(ka)).normalize()
      this.keyLamp.target.position.copy(this.look); this.keyLamp.position.copy(this.look).addScaledVector(d, 18)
      this.keyLamp.color.setRGB(1, 0.94, 0.86); this.keyLamp.intensity = this.key
      // sky: a direction above the table
      const sr = Math.sqrt(u[6]), sa = TAU * u[7]
      d.set(sr * Math.cos(sa), Math.sqrt(1 - u[6]) + 0.04, sr * Math.sin(sa)).normalize()
      this.skyLamp.target.position.copy(this.look); this.skyLamp.position.copy(this.look).addScaledVector(d, 18)
      this.skyLamp.color.copy(this.room(d)); this.skyLamp.intensity = 2.4 * this.sky
      this.seed = k
      renderer.setRenderTarget(gl.one); renderer.setClearColor(0, 1); renderer.clear()
      renderer.render(this.scene, camera)
      add.u.one.value = gl.one.texture
      renderer.setRenderTarget(gl.sum)
      renderer.render(add.s, cam)
    }
    out.u.sum.value = gl.sum.texture; out.u.n.value = n; out.u.vig.value = this.vignette
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(out.s, cam)
    return renderer.domElement
  }
}

// ── The film ────────────────────────────────────────────────────────────────
// Eight seconds of paper theatre in four shots. It is the input of every video
// tool below, so the same boat, balloon, train and town turn up in several cards.

const FILM_FPS = 24
const FILM = { sea: 52, dunes: 34, forest: 62, town: 44 }

const ridge = (w, y, amp, len, phase, floor = -4) => {
  const pts = [[-w, floor]]
  for (let x = -w; x <= w; x += 0.06) pts.push([x, y + amp * Math.sin((x / len) * TAU + phase) + amp * 0.45 * Math.sin((x / len) * 2.7 * TAU + phase * 2.1)])
  return poly([...pts, [w, floor]])
}
const wave = (w, y, amp, len) => { const pts = [[-w, -4]]; for (let x = -w; x <= w; x += 0.05) pts.push([x, y + amp * Math.sin((x / len) * TAU)]); return poly([...pts, [w, -4]]) }

const SHOTS = {
  sea() {
    const s = new Studio({ eye: [0, 1.5, 11], look: [0, 1.35, 0], fov: 24, sweep: null, lens: 0.03, key: 2.7, sky: 1.1, bounce: 0.2, hue: '#7fd6e8', vignette: 0.35, span: 0.5 })
    s.add(at(mesh(new THREE.PlaneGeometry(30, 16), '#14506a'), 0, 2, -2.6))
    s.add(at(cyl(0.85, 0.85, 0.08, mat('#f6e9c8', { emissive: '#f6e0a8', emissiveIntensity: 0.55 })), 1.75, 2.75, -2.3, 0, Math.PI / 2))
    const waves = [['#1b6f86', 1.15, -1.7], ['#1f8a9c', 0.75, -1.05], ['#46b1b4', 0.32, -0.4], ['#a5dbd0', -0.12, 0.25], ['#f1efe2', -0.5, 0.9]].map(([c, y, z], i) => [s.add(at(cut(wave(9, y, 0.13 + i * 0.012, 1.5 + i * 0.12), 0.07, c), 0, 0, z)), i])
    const boat = group(
      at(cut(poly([[-0.8, 0.28], [0.85, 0.28], [0.5, -0.18], [-0.5, -0.18]]), 0.12, '#f3e6cf', 0.01), 0, 0, 0),
      at(cut(poly([[0, 0], [0.86, 0], [0, 1.5]]), 0.05, ROSE), 0.06, 0.36, 0.03),
      at(cut(poly([[0, 0], [-0.6, 0], [0, 1.2]]), 0.05, '#ffb199'), -0.06, 0.36, 0.03),
      at(box(0.06, 1.7, 0.06, '#5b3a2e', 0.02), 0, 1.02, 0.02),
    )
    s.add(boat)
    return { s, update: (t) => {
      waves.forEach(([w, i]) => { w.position.x = (i % 2 ? -1 : 1) * (1.5 + i * 0.12) * 0.9 * t; w.position.y = 0.05 * Math.sin(TAU * (t * 1.2 + i * 0.2)) })
      boat.position.set(-1.7 + 1.5 * t, 0.98 + 0.09 * Math.sin(TAU * t * 1.3), -0.62); boat.rotation.z = 0.11 * Math.sin(TAU * t * 1.3 + 1)
    } }
  },
  dunes() {
    const s = new Studio({ eye: [0, 1.6, 11], look: [0, 1.5, 0], fov: 24, sweep: null, lens: 0.03, key: 2.9, bounce: 0.3, hue: '#ffb37a', vignette: 0.3, span: 0.5 })
    s.add(at(mesh(new THREE.PlaneGeometry(30, 16), '#f3a65c'), 0, 2, -2.6))
    s.add(at(cyl(1.15, 1.15, 0.08, mat('#fff1cf', { emissive: '#ffe0a0', emissiveIntensity: 0.5 })), -1.7, 1.7, -2.3, 0, Math.PI / 2))
    ;[['#e07a3f', 1.0, 0.3, 5, 0.6, -1.7], ['#bf4f35', 0.42, 0.26, 6.2, 2.2, -0.9], ['#86303a', -0.1, 0.24, 5, 4.4, 0], ['#4d1f33', -0.62, 0.16, 7, 1, 0.8]].forEach(([c, y, a, l, p, z]) => s.add(at(cut(ridge(9, y, a, l, p), 0.08, c), 0, 0, z)))
    const skin = texture(canvas(512, 8, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#fbf0dc' : i % 4 ? ROSE : '#2f6f8f'; x.fillRect(i * 32, 0, 32, 8) } }))
    const balloon = group(
      lathe([[0, 1.02], [0.35, 0.96], [0.68, 0.74], [0.82, 0.4], [0.76, 0.02], [0.5, -0.38], [0.2, -0.68], [0.16, -0.72]], mat('#ffffff', { map: skin })),
      at(box(0.26, 0.2, 0.26, '#7a4a30'), 0, -1.08, 0),
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => tube([V(x * 0.14, -0.7, z * 0.14), V(x * 0.12, -1, z * 0.12)], 0.01, '#4d2a20', 4)),
    )
    s.add(balloon)
    return { s, update: (t) => { balloon.position.set(1.1 + 0.55 * t, 1.75 + 0.75 * t, -0.35); balloon.rotation.y = 0.4 + t * 0.7 } }
  },
  forest() {
    const s = new Studio({ eye: [0, 1.6, 11], look: [0, 1.5, 0], fov: 24, sweep: null, lens: 0.03, key: 2.6, bounce: 0.2, hue: '#cfeccf', vignette: 0.3, span: 0.5 })
    s.add(at(mesh(new THREE.PlaneGeometry(30, 16), '#d5e6d2'), 0, 2, -3))
    const r = rng(5)
    const pine = (h, c) => { const pts = [], n = 5; for (let i = 0; i <= n; i++) { const y = (i / n) * h, x = (1 - i / n) * h * 0.3 + 0.02; pts.push([x + (i < n ? 0.1 * h * (1 - i / n) : 0), y], [Math.max(0.01, x - 0.05), y + h / n * 0.5]) } return cut(poly([...pts, ...pts.map(([x, y]) => [-x, y]).reverse()]), 0.07, c) }
    ;[['#a9cbb0', -2.3, 1.05, 1.9], ['#6fa585', -1.6, 0.7, 2], ['#3a7a62', -0.9, 0.35, 1.7]].forEach(([c, z, y, h], row) => { for (let x = -6; x < 6.2; x += 0.75 + row * 0.12) s.add(at(pine(h * (0.7 + 0.6 * r()), c), x + 0.3 * r(), y - 0.2, z)); s.add(at(cut(ridge(9, y - 0.1, 0.08, 4, row), 0.07, c), 0, 0, z)) })
    const bridge = new THREE.Shape(); bridge.moveTo(-9, -4); bridge.lineTo(-9, 0.62); bridge.lineTo(9, 0.62); bridge.lineTo(9, -4)
    for (let x = -8; x < 9; x += 1.6) { const a = new THREE.Path(); a.moveTo(x - 0.62, -3.9); a.lineTo(x - 0.62, -0.3); a.absarc(x, -0.3, 0.62, Math.PI, 0, true); a.lineTo(x + 0.62, -3.9); bridge.holes.push(a) }
    s.add(at(cut(bridge, 0.4, '#f0e4cc', 0.01), 0, 0, -0.35))
    const car = (w, c, engine) => { const g = group(at(box(w, 0.55, 0.42, c, 0.07), 0, 0.42, 0), at(box(w + 0.04, 0.07, 0.46, '#3b1420', 0.02), 0, 0.13, 0)); for (let x = -w / 2 + 0.24; x < w / 2 - 0.1; x += 0.32) g.add(at(box(0.2, 0.2, 0.02, mat('#ffe7a8', { emissive: '#ffd27a', emissiveIntensity: 0.7 }), 0.01), x, 0.48, 0.215)); if (engine) g.add(at(cyl(0.07, 0.1, 0.3, '#3b1420'), w / 2 - 0.25, 0.82, 0)); return g }
    const train = group(at(car(1.1, '#c9283e', true), 2.55), at(car(1.3, '#e8475a'), 1.25), at(car(1.3, '#e8475a'), -0.15), at(car(1.3, '#e8475a'), -1.55))
    s.add(train)
    ;[['#1f5347', 0.95, -0.55, 1.6]].forEach(([c, z, y, h]) => { for (const x of [-4.4, -3.4, 3.1, 4.2, 5]) s.add(at(pine(h * (0.8 + 0.5 * r()), c), x, y - 0.55, z)); s.add(at(cut(ridge(9, y - 0.2, 0.1, 5, 1), 0.07, c), 0, 0, z)) })
    return { s, update: (t) => train.position.set(-3.6 + 6.4 * t, 0.62, -0.15) }
  },
  town() {
    const s = new Studio({ eye: [0, 1.6, 11], look: [0, 1.5, 0], fov: 24, sweep: null, lens: 0.03, key: 1.5, sky: 0.8, bounce: 0.6, hue: '#8f7bff', vignette: 0.35, span: 0.5 })
    s.add(at(mesh(new THREE.PlaneGeometry(30, 16), '#2a1c63'), 0, 2, -2.8))
    const r = rng(11)
    for (let i = 0; i < 40; i++) s.add(at(mesh(new THREE.CircleGeometry(0.012 + 0.02 * r(), 8), glow('#fff3d6', 1.4), false), -5 + 10 * r(), 1.8 + 2.4 * r(), -2.75))
    s.add(at(cyl(0.6, 0.6, 0.06, mat('#fbe9c4', { emissive: '#ffe2a0', emissiveIntensity: 1 })), -1.9, 2.95, -2.6, 0, Math.PI / 2))
    ;[['#4a2f93', -1.9, 1.5, 2.6], ['#37206f', -1, 0.9, 2.2], ['#241450', 0, 0.35, 1.7]].forEach(([c, z, base, h], row) => {
      for (let x = -6; x < 6; ) {
        const w = 0.7 + 0.6 * r(), H = h * (0.45 + 0.75 * r())
        const top = r() < 0.4 ? [[w, base + H], [w / 2, base + H + 0.4], [0, base + H]] : [[w, base + H], [0, base + H]]
        s.add(at(cut(poly([[0, -4], [w, -4], ...top]), 0.08, c), x, 0, z))
        for (let wy = base + H - 0.25; wy > -0.4; wy -= 0.3) for (let wx = 0.14; wx < w - 0.16; wx += 0.22) if (r() < 0.34 + row * 0.08) s.add(at(mesh(new THREE.PlaneGeometry(0.11, 0.15), glow(r() < 0.8 ? '#ffc65c' : '#ff9d6b', 2.3), false), x + wx + 0.05, wy, z + 0.09))
        x += w + 0.03
      }
    })
    const star = group(mesh(new THREE.CircleGeometry(0.055, 16), glow('#ffffff', 5), false), at(cut(poly([[0, 0.05], [0, -0.05], [-1.5, 0]]), 0.001, glow('#cbbcff', 1.6)), 0, 0, -0.01))
    star.rotation.z = -0.32
    s.add(star)
    return { s, update: (t) => star.position.set(-1 + 3.6 * t, 3.5 - 1.2 * t, -2.5) }
  },
  // Not in the film: one pond, from a flat prompt and from a better one
  koi(golden) {
    const s = new Studio({ eye: [0, 11, 0.6], look: [0, 0, 0], fov: 24, sweep: null, lens: 0.02, key: golden ? 3.4 : 1.3, sky: golden ? 0.9 : 1.6, bounce: golden ? 0.9 : 0, hue: golden ? '#ffb347' : '#ffffff', vignette: golden ? 0.5 : 0.1, span: 0.5 })
    s.add(at(mesh(new THREE.PlaneGeometry(20, 14), golden ? '#0d5f63' : '#6f8f92'), 0, -0.6, 0, 0, -Math.PI / 2))
    const flat = (pts, c, y, d = 0.06) => at(cut(poly(pts), d, c, 0.01), 0, y, 0, 0, -Math.PI / 2)
    const ring = (r, n, f = () => 1) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return [r * f(a) * Math.cos(a), r * f(a) * Math.sin(a)] })
    const pad = (x, z, r, a) => { const o = flat([[0, 0], ...ring(r, 40).slice(3, 38)], golden ? '#5f9a4a' : '#8aa083', -0.05); o.position.x = x; o.position.z = z; o.rotation.z = a; s.add(o) }
    ;[[-3.2, -1.5, 0.8, 1], [-2.3, -1.9, 0.5, 3], [3.3, 1.5, 0.9, 5], [2.6, 0.9, 0.42, 2], [3.6, -1.7, 0.55, 4], [-3.6, 1.7, 0.6, 0]].forEach((p) => pad(...p))
    const koi = (x, z, a, k, c1, c2) => {
      const g = new THREE.Group(), n = 40, body = [], w = (u) => 0.36 * Math.sin(Math.PI * Math.min(1, u * 1.12 + 0.06)) ** 0.8 * (1 - 0.55 * u) + 0.02, mid = (u) => 0.22 * Math.sin(u * 4.4 + k) * u
      for (let i = 0; i <= n; i++) body.push([i / n * 2.3 - 1.1, mid(i / n) + w(i / n)])
      for (let i = n; i >= 0; i--) body.push([i / n * 2.3 - 1.1, mid(i / n) - w(i / n)])
      const e = [1.15, mid(1)]
      g.add(flat(body, c1, 0), flat([[e[0], e[1] + 0.05], [e[0] + 0.62, e[1] + 0.42], [e[0] + 0.42, e[1]], [e[0] + 0.58, e[1] - 0.34], [e[0], e[1] - 0.05]], c2, -0.04), flat([[-0.45, 0.3], [-0.1, 0.72], [0.12, 0.3]], c2, -0.05), flat([[-0.45, -0.3], [-0.1, -0.72], [0.12, -0.3]], c2, -0.05))
      for (const [px, py, r] of [[-0.55, 0.05, 0.2], [0.15, 0.02, 0.17], [0.7, mid(0.78), 0.1]]) { const o = flat(ring(r, 24, (q) => 1 + 0.2 * Math.sin(q * 3 + px)).map(([u, v]) => [u + px, v + py]), c2, 0.055, 0.015); g.add(o) }
      for (const d of [-1, 1]) g.add(at(ball(0.035, '#1b1b22', 12), -0.92, 0.09, d * 0.15))
      g.position.set(x, 0, z); g.rotation.y = a; s.add(g)
    }
    koi(-0.9, -0.55, 0.35, 0.4, golden ? '#fff3df' : '#dfe0dc', golden ? '#ff5a2c' : '#c98f7a')
    koi(1.1, 0.75, 2.7, 1.8, golden ? '#ff8a35' : '#c9a58e', golden ? '#fff3df' : '#dfe0dc')
    if (golden) for (let i = 0; i < 6; i++) { const y = -1.8 + i * 0.75; s.add(tube(Array.from({ length: 14 }, (_, k) => V(-6 + k * 0.95, -0.52, y + 0.28 * Math.sin(k * 1.7 + i * 2.1))), 0.02, glow('#ffd98a', 0.75), 160)) }
    return { s }
  },
}

// ── Splats ──────────────────────────────────────────────────────────────────

// Points on the visible surface of a model, as flat round splats
function sampleSplats(model, count, seed = 3, light = KEY) {
  model.updateMatrixWorld(true)
  const r = rng(seed)
  const tris = []
  model.traverse((o) => {
    if (!o.isMesh) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
    const p = g.attributes.position, n = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld)
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((k) => V().fromBufferAttribute(p, i + k).applyMatrix4(o.matrixWorld))
      const m = [0, 1, 2].map((k) => V().fromBufferAttribute(n, i + k).applyMatrix3(nm).normalize())
      const area = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).length() / 2
      if (area > 1e-9) tris.push({ v, m, area: area * (o.userData.dense || 1), color: o.material.color, size: o.userData.size || 1 })
    }
  })
  let total = 0
  const acc = tris.map((t) => (total += t.area))
  const out = []
  for (let i = 0; i < count; i++) {
    const x = r() * total
    let lo = 0, hi = acc.length - 1
    while (lo < hi) { const mid = (lo + hi) >> 1; if (acc[mid] < x) lo = mid + 1; else hi = mid }
    const t = tris[lo]
    let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b }
    const mix = (k) => k[0].clone().multiplyScalar(1 - a - b).addScaledVector(k[1], a).addScaledVector(k[2], b)
    const p = mix(t.v), n = mix(t.m).normalize()
    const lit = 0.3 + 0.85 * Math.max(0, n.dot(light)) + 0.18 * Math.max(0, n.y)
    const c = t.color.clone().multiplyScalar(lit * (0.86 + 0.28 * r()))
    const s = (0.022 + 0.03 * r()) * t.size
    out.push({ p, n, c, s: [s * (0.8 + 0.7 * r()), s * (0.8 + 0.7 * r())], o: 0.75 + 0.25 * r() })
  }
  return out
}

// Draws splats as flat gaussian discs. Every pass keeps a random part of each
// one, so no sorting is needed and the mean of all passes is smooth.
function splatMesh(list) {
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const n = list.length
  const [pos, quat, size, color, extra] = [3, 4, 2, 4, 4].map((k) => new Float32Array(n * k))
  const z = V(0, 0, 1), q = new THREE.Quaternion()
  list.forEach((s, i) => {
    s.p.toArray(pos, i * 3)
    q.setFromUnitVectors(z, s.n).toArray(quat, i * 4)
    size.set(s.s, i * 2)
    color.set([s.c.r, s.c.g, s.c.b, s.o], i * 4)
    extra.set(s.e || [0, 0, 0, 0], i * 4)
  })
  for (const [name, a, k] of [['pos', pos, 3], ['quat', quat, 4], ['size', size, 2], ['color', color, 4], ['extra', extra, 4]]) g.setAttribute(name, new THREE.InstancedBufferAttribute(a, k))
  const m = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { seed: { value: 0 }, time: { value: 0 }, grow: { value: 1 } },
    vertexShader: `
      attribute vec3 pos; attribute vec4 quat, color, extra; attribute vec2 size;
      uniform float time, grow; varying vec2 q; varying vec4 c; varying float id;
      vec3 turn(vec4 r, vec3 v) { return v + 2. * cross(r.xyz, cross(r.xyz, v) + r.w * v); }
      void main() {
        q = position.xy * 2.2; c = color; id = float(gl_InstanceID);
        vec3 p = pos; float k = grow;
        MOVE
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p + turn(quat, vec3(position.xy * size * 2.2 * k, 0.)), 1.);
      }`,
    fragmentShader: `
      uniform float seed; varying vec2 q; varying vec4 c; varying float id;
      float h(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void main() {
        if (h(vec3(gl_FragCoord.xy, seed * 7.13 + id * .37)) > c.a * exp(-.5 * dot(q, q))) discard;
        gl_FragColor = vec4(c.rgb, 1.);
      }`,
  })
  const o = new THREE.Mesh(g, m)
  o.frustumCulled = false
  return o
}

// ── The cards ───────────────────────────────────────────────────────────────
// Each returns the studio and update(t): t runs from 0 to 1 and 0 is the still.

const CARDS = {}
const card = (id, tag, secs, build, o = {}) => { CARDS[id] = { tag, secs, build, ...o } }

// 8B is rate limited, so the request bounces on to 70B (rules.ts, fallback.ts)
card('groq-llm-router', 'AI', 3.6, () => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [-1.6, 4.5, 11.2], look: [0.25, 1.42, 0], fov: 25, lens: 0.06, focus: [0, 1.4, 0.8] })
  const tower = (x, w, h, name) => {
    const g = group(at(box(w, h, w, mat(GRAPHITE, { roughness: 0.55 }), 0.09), 0, h / 2, 0))
    g.add(at(decal(w * 0.96, w * 0.62, words(name, w * (name.length > 3 ? 88 : 112), PAPER)), 0, h - w * 0.42, w / 2 + 0.004))
    const cup = lathe([[w * 0.27, 0], [w * 0.36, 0], [w * 0.39, 0.13], [w * 0.36, 0.17], [w * 0.31, 0.14], [w * 0.28, 0.03], [0, 0.02]], mat('#4a4a57', { roughness: 0.4 }))
    cup.position.y = h
    g.add(cup)
    g.position.x = x
    s.add(g)
    return { x, y: h + 0.05, g }
  }
  const a = tower(-2.35, 1.15, 1.05, '8B'), b = tower(-0.2, 1.5, 1.75, '70B'), c = tower(2.45, 1.9, 2.45, '120B')
  const lid = at(cyl(0.45, 0.45, 0.09, mat(ROSE, { roughness: 0.5 })), a.x, 1.2, 0)
  s.add(lid)
  const sign = at(group(at(box(0.92, 0.5, 0.07, mat(ROSE, { roughness: 0.5 }), 0.06), 0, 0.42, 0), at(decal(0.92, 0.5, words('429', 98, '#fff')), 0, 0.42, 0.04), at(box(0.05, 0.4, 0.05, '#4a4a57', 0.01), 0, 0.1, 0)), a.x - 0.35, 1.1, -0.42)
  s.add(sign)
  const lamp = mat(hue, { emissive: hue, emissiveIntensity: 0.25, roughness: 0.35 })
  const req = ball(0.3, lamp)
  s.add(req)
  const ring = at(mesh(new THREE.TorusGeometry(0.56, 0.035, 16, 80), glow(hue, 1.4), false), b.x, b.y + 0.12, 0, 0, Math.PI / 2)
  s.add(ring)
  const hop = (p, q, h, k) => V(lerp(p.x, q.x, k), lerp(p.y, q.y, k) + h * 4 * k * (1 - k), 0)
  const A = V(a.x, 1.55, 0), B = V(b.x, b.y + 0.3, 0)
  const trail = [0.16, 0.3, 0.44, 0.72, 0.85].map((k) => { const m = ball(0.045, glow(hue, 0.9), 16); m.castShadow = false; m.position.copy(hop(A, B, 1.15, k)); s.add(m); return [m, k] })
  // still: in the air, half of the way over
  const from = V(-5.6, 3.6, 0), out = V(b.x, b.y - 1.2, 0)
  return { s, update: (t) => {
    const u = (t + 0.36) % 1
    // 0 .22 falls onto 8B | .22 .52 over to 70B | .6 .75 answered | .75 1 next one waits outside
    if (u < 0.22) { const k = u / 0.22; req.position.set(lerp(from.x, A.x, k), lerp(from.y, A.y, k * k), 0) }
    else if (u < 0.5) req.position.copy(hop(A, B, 1.15, (u - 0.22) / 0.28))
    else req.position.copy(B).lerp(out, seg(u, 0.62, 0.8))
    req.visible = u < 0.8
    const hit = Math.exp(-Math.max(0, u - 0.22) * 40) * (u > 0.22)
    lid.position.y = 1.2 - 0.06 * hit
    sign.rotation.z = 0.05 * hit * Math.sin(u * 200)
    trail.forEach(([m, k]) => m.scale.setScalar(Math.max(0.001, (u > 0.22 + 0.28 * k ? 1 : 0) * (1 - lin(u, 0.55, 0.75)))))
    const on = lin(u, 0.48, 0.52) * (1 - lin(u, 0.82, 0.98))
    ring.scale.setScalar(1 + 0.5 * seg(u, 0.5, 0.75)); ring.material.color.set(hue).multiplyScalar(0.05 + 1.5 * on * (1 - lin(u, 0.55, 0.8)))
    lamp.emissiveIntensity = 0.25 + 0.6 * on
  } }
})

// The five axes of a prompt as the rings of a lens; the names are the tool's
// own presets, the chosen ones are what `enrich` was given
card('realism-prompt-engine', 'AI', 4.4, ({ presets, chosen }) => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [2.4, 6.1, 7.9], look: [0, 1.36, 0], fov: 25, lens: 0.05, focus: [0.4, 1.7, 1.5] })
  const facing = Math.atan2(2.4, 7.9)
  const body = mat('#2b2b34', { roughness: 0.42, metalness: 0.35 })
  s.add(lathe([[0, 0], [1.28, 0], [1.34, 0.06], [1.34, 0.26], [1.42, 0.32], [1.42, 0.36]], body))
  const rings = Object.keys(chosen).map((axis, i) => {
    const names = [chosen[axis], ...presets[axis].filter((p) => p !== chosen[axis]).sort((a, b) => a.length - b.length).slice(0, 3)]
    const R = 1.5 - (i % 2) * 0.05, H = 0.44
    const map = texture(canvas(4096, 224, (x, w, h) => {
      x.fillStyle = i % 2 ? '#30303a' : '#3b3b47'; x.fillRect(0, 0, w, h)
      names.forEach((n, k) => {
        const c = document.createElement('canvas'); c.width = w / 4; c.height = h
        words(n.replaceAll('_', ' '), n.length > 14 ? 104 : 118, k ? '#c9c2b4' : hue, '600 {}px Geist, Segoe UI, sans-serif')(c.getContext('2d'), w / 4, h)
        x.drawImage(c, (k * w) / 4, 0)
        x.fillStyle = '#8d8a92'; x.fillRect((k * w) / 4 - 3, h * 0.2, 6, h * 0.6)
      })
    }))
    const g = group(
      mesh(new THREE.CylinderGeometry(R, R, H, 160, 1, true), mat('#ffffff', { map, roughness: 0.5 })),
      at(mesh(new THREE.TorusGeometry(R - 0.02, 0.035, 14, 160), body), 0, H / 2, 0, 0, Math.PI / 2),
    )
    g.position.y = 0.36 + H / 2 + i * (H + 0.035)
    s.add(g)
    return { g, i }
  })
  const top = 0.36 + 5 * 0.475
  s.add(at(lathe([[1.42, 0], [1.5, 0.05], [1.5, 0.24], [1.4, 0.3], [1.28, 0.22], [1.1, 0.02], [1.02, -0.1]], mat('#24242c', { roughness: 0.35, metalness: 0.4 })), 0, top, 0))
  s.add(at(mesh(new THREE.SphereGeometry(2, 96, 48, 0, TAU, 0, 0.55), mat('#171029', { roughness: 0.16, metalness: 0.55, envMapIntensity: 1.1 })), 0, top - 1.74, 0))
  // the coloured ghosts of a coated front element
  for (const [r, x, z, c, o] of [[0.62, -0.12, 0.1, '#5b3fd0', 0.3], [0.4, 0.16, -0.12, '#1fb6a6', 0.32], [0.2, 0.36, -0.3, '#ffb84d', 0.5]]) s.add(at(mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }), false), x, top + 0.27, z, 0, -Math.PI / 2))
  const mark = at(box(0.07, 0.2, 0.05, glow(hue, 1.3), 0.02), 1.43 * Math.sin(facing), 0.2, 1.43 * Math.cos(facing), facing)
  s.add(mark)
  const turn = [1, -1, 2, -1, 1]
  return { s, update: (t) => rings.forEach(({ g, i }) => {
    // each ring looks for its preset and snaps back, one after another
    const a = 0.04 + i * 0.05, k = seg(t, a, a + 0.26), b = outBack(lin(t, 0.52 + i * 0.075, 0.68 + i * 0.075), 1.2)
    g.rotation.y = facing - Math.PI / 4 + (Math.PI / 2) * turn[i] * (k - b)
  }) }
})

// The sample script of the repository, folded open. The parser finds the scenes,
// the thread links the ones that share a place.
card('rag-cinematic', 'AI', 4.4, ({ scenes }) => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [-1.2, 3.9, 11], look: [0, 1.42, 0], fov: 25, lens: 0.05, focus: [0, 1.4, 0.4], softness: 0.1 })
  const W = 1.36, H = 2.15, fold = 0.5
  const place = scenes.map((x) => x.heading.replace(/ - .*/, ''))
  const linked = scenes.map((_, i) => i).filter((i) => place[i] === place[0])
  let x = (-scenes.length * W * Math.cos(fold)) / 2, z = 0.3
  const pages = scenes.map((sc, i) => {
    const dir = i % 2 ? -1 : 1
    const [name, time = ''] = sc.heading.split(' - ')
    const on = linked.includes(i)
    const face = (lit) => texture(canvas(544, 860, (c, w, h) => {
      c.fillStyle = PAPER; c.fillRect(0, 0, w, h)
      if (lit) { c.fillStyle = hue; c.beginPath(); c.roundRect(28, 52, w - 56, 150, 18); c.fill() }
      c.fillStyle = lit ? '#241503' : '#4a4640'; c.font = '700 60px "Courier New", monospace'
      c.fillText(name, 48, 116, w - 96); c.font = '700 58px "Courier New", monospace'; c.fillText(time.split(' ')[0], 48, 178, w - 96)
      let y = 262
      for (const line of sc.body.split('\n')) {
        const l = line.trim(); if (!l) { y += 14; continue }
        if (y > h - 60) break
        const talk = /^[A-Z ]+$/.test(l)
        c.fillStyle = talk ? '#8d867a' : '#c3bcae'; c.beginPath(); c.roundRect(talk ? 200 : 48, y, Math.min(w - 96, l.length * 7.2) * (talk ? 1.6 : 1), 15, 7); c.fill(); y += 32
      }
    }))
    const cx = x + (W / 2) * Math.cos(fold), cz = z - (dir * W / 2) * Math.sin(fold)
    const g = at(group(box(W, H, 0.03, mat('#ddd5c4'), 0.01)), cx, H / 2 + 0.01, cz, dir * fold)
    const plain = at(decal(W - 0.01, H - 0.01, face(false)), 0, 0, 0.0165); g.add(plain)
    const lit = on ? at(decal(W - 0.01, H - 0.01, face(true)), 0, 0, 0.018) : null; if (lit) g.add(lit)
    s.add(g)
    x += W * Math.cos(fold); z -= dir * W * Math.sin(fold)
    return { g, lit, pin: V(cx + 0.03, H + 0.04, cz) }
  })
  const pins = linked.map((i) => s.add(at(ball(0.085, mat(hue, { roughness: 0.3, emissive: hue, emissiveIntensity: 0.25 }), 24), ...pages[i].pin.toArray())))
  const threads = linked.slice(1).map((i, k) => {
    const a = pages[linked[k]].pin, b = pages[i].pin, m = a.clone().lerp(b, 0.5); m.y += 0.32 + a.distanceTo(b) * 0.14
    const o = tube([a, a.clone().lerp(m, 0.55).setY(lerp(a.y, m.y, 0.8)), m, b.clone().lerp(m, 0.55).setY(lerp(b.y, m.y, 0.8)), b], 0.026, mat(hue, { emissive: hue, emissiveIntensity: 0.35 }), 90)
    s.add(o); return o
  })
  return { s, update: (t) => {
    const off = seg(t, 0.06, 0.24)
    const on = (k) => Math.max(1 - off, lin(t, 0.36 + k * 0.2, 0.42 + k * 0.2))
    linked.forEach((i, k) => { const v = on(k); pages[i].lit.material.opacity = v; pages[i].g.position.y = H / 2 + 0.01 + 0.1 * seg(v, 0, 1); pins[k].position.y = pages[i].pin.y + 0.1 * v; pins[k].scale.setScalar(Math.max(0.001, outBack(v))) })
    threads.forEach((o, k) => { o.position.y = 0.1; const n = o.geometry.index.count, v = Math.max(1 - off, smooth(lin(t, 0.42 + k * 0.2, 0.56 + k * 0.2))); o.geometry.setDrawRange(0, Math.floor((v * n) / 84) * 84); o.visible = v > 0.01 })
  } }
})

// A drawer of code, one card per function; a question lifts the ones that answer
card('rag-codebase-search', 'AI', 4.2, ({ chunks }) => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [-3.9, 4.6, 8.6], look: [0.05, 1.42, 0], fov: 26, lens: 0.055, focus: [0, 1.7, 1.1] })
  const wood = mat('#3a3a46', { roughness: 0.6 })
  const W = 3.7, D = 4.4
  s.add(at(box(W, 0.12, D, wood), 0, 0.06, 0), at(box(0.12, 1, D, wood), -W / 2, 0.5, 0), at(box(0.12, 1, D, wood), W / 2, 0.5, 0), at(box(W + 0.12, 1.12, 0.14, wood), 0, 0.56, D / 2), at(box(W + 0.12, 1, 0.12, wood), 0, 0.5, -D / 2))
  s.add(at(group(box(1.1, 0.36, 0.05, mat('#c9a15a', { metalness: 0.7, roughness: 0.35 }), 0.03), at(box(0.94, 0.22, 0.02, PAPER, 0.01), 0, 0, 0.03)), 0, 0.6, D / 2 + 0.09))
  const up = [6, 13, 19]
  const ink = ['#6f6a60', '#b06a1e', '#4f7a6a', '#8d867a']
  const cards = Array.from({ length: 27 }, (_, i) => {
    const k = up.indexOf(i), c = chunks[i % chunks.length]
    const w = 3.35, h = 1.62
    const front = texture(canvas(1072, 518, (x, cw, ch) => {
      x.fillStyle = k >= 0 ? '#fff6e4' : PAPER; x.fillRect(0, 0, cw, ch)
      if (k >= 0) { x.fillStyle = hue; x.fillRect(0, 0, cw, 118); x.fillStyle = '#241503'; x.font = '600 74px "Geist Mono", Consolas, monospace'; x.fillText(c.name, 40, 84, 640); x.textAlign = 'right'; x.font = '500 62px "Geist Mono", Consolas, monospace'; x.fillText(`${c.start}-${c.end}`, cw - 40, 82) }
      let y = k >= 0 ? 160 : 44
      for (const line of c.text.split('\n')) {
        if (y > ch - 30) break
        let px = 40 + (line.length - line.trimStart().length) * 13
        line.trim().split(/\s+/).forEach((q, j) => { const pw = q.length * 13; if (px + pw < cw - 40 && pw) { x.fillStyle = ink[(q.length + j) % 4]; x.beginPath(); x.roundRect(px, y, pw, 17, 8); x.fill() } px += pw + 16 })
        y += 38
      }
    }))
    const g = group(box(w, h, 0.035, mat(k >= 0 ? '#fff6e4' : '#ddd5c4'), 0.015), at(decal(w - 0.02, h - 0.02, front), 0, 0, 0.0195))
    g.rotation.x = -0.2
    g.userData = { z: D / 2 - 0.42 - i * 0.143, k }
    s.add(g)
    return g
  })
  return { s, update: (t) => cards.forEach((g) => {
    const { z, k } = g.userData
    const away = seg(t, 0.06 + k * 0.03, 0.24 + k * 0.03), home = outBack(lin(t, 0.46 + k * 0.11, 0.64 + k * 0.11), 1.4)
    const v = k < 0 ? 0 : 1 - away + (t > 0.4 ? home : 0)
    const h = k < 0 ? 0 : v * (0.62 + 0.42 * k)
    // a small wave runs along the cards while they are searched
    const n = Math.exp(-(((t - 0.26) * 13 - (D / 2 - z)) ** 2) * 2.4) * (t > 0.2 && t < 0.72 ? 1 : 0)
    g.position.set(0, 0.9 + h * Math.cos(0.2) + 0.12 * n, z - h * Math.sin(0.2))
    g.rotation.x = -0.2 - 0.1 * n
  }) }
})

// Two versions of one prompt on a balance; every vote is a coin on a pan
card('prompt-arena', 'AI', 4.4, async ({ prints }) => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [-1.6, 3.7, 10.6], look: [0, 1.72, 0], fov: 25, lens: 0.05, focus: [0, 1.6, 0.6] })
  const brass = mat('#c9974a', { metalness: 0.75, roughness: 0.32, envMapIntensity: 1 }), dark = mat(GRAPHITE, { roughness: 0.5 })
  s.add(lathe([[0, 0], [1, 0], [1.02, 0.08], [0.9, 0.16], [0.3, 0.24], [0.13, 0.4], [0.1, 1.2], [0.15, 1.26], [0.09, 1.34], [0.075, 3.05], [0.17, 3.12], [0, 3.3]], dark))
  const beam = at(group(box(5.1, 0.11, 0.14, brass, 0.05), at(ball(0.17, brass, 32), 0, 0, 0), at(cut(poly([[-0.04, 0], [0.04, 0], [0, -0.95]]), 0.03, glow(hue, 0.9)), 0, 0, 0.09)), 0, 3.12, 0)
  s.add(beam)
  const side = async (dir, src) => {
    const g = new THREE.Group()
    const pan = lathe([[0, 0], [1.02, 0], [1.14, 0.08], [1.16, 0.13], [1.1, 0.12], [1, 0.05], [0, 0.04]], brass)
    const photo = at(group(box(2.02, 1.2, 0.07, PAPER, 0.02), at(decal(1.86, 1.04, await picture(src)), 0, 0, 0.037)), 0, 0.68, 0, -0.12 * dir, -0.1)
    const strings = [[-1.08, 0.2], [1.08, 0.2], [0, -1.1]].map(([x, z]) => tube([V(x, 0.12, z), V(0, 2.1, 0)], 0.014, mat('#a98a55', { metalness: 0.6, roughness: 0.4 }), 4))
    g.add(pan, photo, ...strings); s.add(g)
    return g
  }
  const A = await side(-1, prints[0]), B = await side(1, prints[1])
  const coin = () => { const c = cyl(0.17, 0.17, 0.07, mat(hue, { roughness: 0.35, emissive: hue, emissiveIntensity: 0.2 }), 40); s.add(c); return c }
  // votes: B, A, B, B
  const votes = [[1, 0], [0, 0], [1, 1], [1, 2]].map(([b, n], i) => ({ c: coin(), b, n, i }))
  return { s, update: (t) => {
    const clear = seg(t, 0.05, 0.2)
    const land = votes.map(({ i }) => 0.34 + i * 0.14)
    const down = votes.map(({ i }) => (t < 0.24 ? 1 - clear : seg(t, land[i] - 0.01, land[i] + 0.09)))
    const lean = votes.reduce((x, v, i) => x + (v.b ? 1 : -1) * down[i], 0) / 2
    const wob = votes.reduce((x, v, i) => x + (t > land[i] ? (v.b ? 1 : -1) * Math.exp(-(t - land[i]) * 16) * Math.sin((t - land[i]) * 60) * 0.03 : 0), 0) * (1 - seg(t, 0.92, 1))
    const a = 0.17 * lean + wob
    beam.rotation.z = -a
    for (const [g, d] of [[A, -1], [B, 1]]) { g.position.set(d * 2.45 * Math.cos(a), 3.12 - d * 2.45 * Math.sin(a) - 2.1, 0); g.rotation.z = -a * 0.12 }
    votes.forEach(({ c, b, n, i }) => {
      const g = b ? B : A, f = lin(t, land[i] - 0.09, land[i])
      const y = t < 0.24 ? clear * 2.4 : (1 - f * f) * 2.6
      c.position.set(g.position.x + (n - 1) * 0.42, g.position.y + 0.1 + y, 0.72 + 0.1 * (n % 2))
      c.scale.setScalar(Math.max(0.001, t < 0.24 ? 1 - seg(t, 0.12, 0.2) : lin(f, 0, 0.12)))
    })
  } }
})

// The same character five times; one take has drifted
card('face-consistency-toolkit', 'AI', 4.4, () => {
  const hue = HUES.AI
  const from = [-0.9, 2.9, 12]
  const s = new Studio({ hue, eye: from, look: [0, 1.3, 0], fov: 24, lens: 0.05, focus: [0, 1.4, 0.7] })
  const doll = ({ hair, gap = 0.17, brow = 0, bun = true, smile = 1 }) => {
    const g = new THREE.Group(), skin = mat('#e9bd92', { roughness: 0.55 }), h = mat(hair, { roughness: 0.6 }), ink = mat('#2a1a14', { roughness: 0.4 })
    g.add(lathe([[0, 0], [0.5, 0], [0.55, 0.06], [0.52, 0.5], [0.4, 0.98], [0.28, 1.2], [0, 1.22]], mat('#2f7f86', { roughness: 0.55 })))
    g.add(at(lathe([[0.36, 0], [0.42, 0.07], [0.36, 0.15], [0.26, 0.17]], mat('#f3e2c0')), 0, 1.02, 0))
    const head = at(new THREE.Group(), 0, 1.62, 0)
    head.add(ball(0.53, skin, 64))
    const cap = mesh(new THREE.SphereGeometry(0.57, 64, 32, 0, TAU, 0, Math.PI * 0.55), h); cap.rotation.x = -0.62; head.add(cap)
    if (bun) head.add(at(ball(0.21, h, 32), 0, 0.6, -0.12)); else for (const x of [-0.3, -0.1, 0.12, 0.32]) head.add(at(ball(0.17, h, 24), x, 0.4 - Math.abs(x) * 0.25, 0.22))
    const on = (o, x, y, r = 0.53) => { const z = Math.sqrt(Math.max(0, r * r - x * x - y * y)); o.position.set(x, y, z); o.lookAt(o.position.clone().multiplyScalar(2).add(V(0, 0, 0))); return o }
    for (const d of [-1, 1]) {
      const e = on(ball(0.052, ink, 24), d * gap, 0.03); e.scale.z = 0.5; head.add(e)
      head.add(on(ball(0.013, glow('#ffffff', 1), 12), d * gap - 0.018, 0.052, 0.565))
      const c = on(ball(0.085, mat('#e58f77'), 24), d * (gap + 0.12), -0.13); c.scale.z = 0.12; if (bun) head.add(c)
      if (brow) { const b = on(box(0.17, 0.04, 0.03, h, 0.015), d * gap, 0.17); b.rotateZ(d * brow); head.add(b) }
    }
    const m = mesh(new THREE.TorusGeometry(0.1, 0.017, 12, 32, Math.PI * 0.8), ink); const p = on(new THREE.Group(), 0, smile > 0 ? -0.12 : -0.27); m.rotation.z = smile > 0 ? Math.PI * 1.1 : Math.PI * 0.1; p.add(m); head.add(p)
    g.add(head); g.userData.head = head
    return g
  }
  const X = [-3.3, -1.65, 0, 1.65, 3.3], ODD = 3
  const same = { hair: '#7a3b22' }
  const dolls = X.map((x, i) => s.add(at(doll(i === ODD ? { hair: '#2b2f4a', gap: 0.12, brow: -0.3, bun: false, smile: -1 } : same), x, 0, 0.25 - Math.abs(i - 2) * 0.12, -x * 0.03)))
  const bracket = (color) => { const g = new THREE.Group(), m = glow(color, 1.15), a = 0.65, l = 0.25, w = 0.045; for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(at(box(l, w, w, m, 0.01), i * (a - l / 2), j * a, 0), at(box(w, l, w, m, 0.01), i * a, j * (a - l / 2), 0)); g.traverse((o) => { o.castShadow = false }); return g }
  const frames = X.map((x, i) => s.add(bracket(i === ODD ? ROSE : hue)))
  const eye = V(...from)
  return { s, update: (t) => {
    const off = seg(t, 0.04, 0.16)
    X.forEach((x, i) => {
      const a = 0.24 + i * 0.09, on = Math.max(1 - off, outBack(lin(t, a, a + 0.09), 2.2) * (t > 0.2 ? 1 : 0))
      frames[i].scale.setScalar(Math.max(0.001, on)); frames[i].visible = on > 0.02
      const d = dolls[i]
      if (i === ODD) { const k = Math.max(1 - seg(t, 0.06, 0.22), seg(t, 0.7, 0.86)); d.position.z = 0.13 - 1.05 * k; d.rotation.x = -0.1 * k; d.rotation.y = -0.05 + 0.32 * k }
      else d.userData.head.rotation.y = 0.12 * Math.sin(TAU * (t + i * 0.21)) - 0.12 * Math.sin(TAU * i * 0.21)
      // each bracket hangs on the line from the camera to its head
      d.updateMatrixWorld(true)
      const c = d.userData.head.getWorldPosition(V()).add(V(0, 0.08, 0)), to = eye.clone().sub(c).normalize()
      frames[i].position.copy(c).addScaledVector(to, 0.75); frames[i].lookAt(eye)
    })
  } }
})

// Five lanes with their own queue: a long video never holds up the pictures
card('comfyui-job-queue', 'AI', 4, () => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [-2.7, 7.2, 10.4], look: [-0.2, 0.2, 0.05], fov: 25, lens: 0.05, focus: [0, 0.5, 0.6] })
  const board = mat('#2e2e38', { roughness: 0.65 }), rail = mat('#454552', { roughness: 0.5 })
  s.add(at(box(9.4, 0.24, 5.2, board, 0.08), 0, 0.12, 0))
  const L = [['video', 3.1, 0.5, 1, 1], ['image', 0.52, 0.3, 6, 6], ['lipsync', 1.2, 0.5, 2, 3], ['audio', 0.8, 0.55, 3, 4], ['mesh', 1.6, 0.6, 1, 2]]
  const z0 = -2.04, dz = 1.02
  for (let i = 0; i <= 5; i++) s.add(at(box(9.2, 0.2, 0.07, rail, 0.03), 0, 0.32, z0 - dz / 2 + i * dz))
  const paper = ['#efe4cf', '#e3cfa6', '#d9b679']
  const items = []
  // a block ends at the machine and at its label, it never comes out behind them
  const inside = [new THREE.Plane(V(-1, 0, 0), 3.9), new THREE.Plane(V(1, 0, 0), 3.7)]
  L.forEach(([name, len, gap, move], i) => {
    const z = z0 + i * dz, pitch = len + gap, n = Math.ceil(9 / pitch) + 1
    s.add(at(group(box(1.75, 0.66, dz - 0.1, mat(GRAPHITE, { roughness: 0.5 }), 0.07), at(decal(1.7, dz - 0.16, words(name, 98, PAPER, '600 {}px Geist, Segoe UI, sans-serif')), 0, 0.334, 0, 0, -Math.PI / 2)), -3.75, 0.55, z))
    for (let k = 0; k < n; k++) { const b = box(len, 0.5, dz - 0.34, mat(i === 0 ? hue : paper[(k + i) % 3], { roughness: 0.6, clippingPlanes: inside, clipShadows: true }), 0.07); s.add(b); items.push({ b, k, n, pitch, len, move, z, x: -3.4 - len / 2 }) }
  })
  // the machine at the end of the lanes
  const face = mat('#4b4b59', { roughness: 0.4, metalness: 0.2 })
  s.add(at(box(1.7, 1.15, 5.36, face, 0.12), 3.95, 0.78, 0))
  const lamps = L.map((_, i) => { s.add(at(box(0.05, 0.62, dz - 0.24, '#0c0c10', 0.02), 3.1, 0.56, z0 + i * dz)); return s.add(at(cyl(0.12, 0.12, 0.05, glow(hue, 1), 32), 3.7, 1.37, z0 + i * dz)) })
  return { s, update: (t) => {
    const busy = L.map(() => 0)
    items.forEach(({ b, k, n, pitch, len, move, z, x }, j) => {
      const span = n * pitch, p = (k * pitch + t * move * pitch + pitch * 0.35) % span
      b.position.set(x + p, 0.53, z); b.visible = x + p - len / 2 < 3.9
      const i = Math.round((z - z0) / dz); if (Math.abs(x + p - 3.4) < len / 2 + 0.12) busy[i] = 1
    })
    lamps.forEach((l, i) => l.material.color.set(hue).multiplyScalar(busy[i] ? 1.7 : 0.12))
  } }
})

// A picture and a prompt per row, a clip per row: three flip books
card('wan-i2v-cli', 'AI', 3.4, async ({ books }) => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [0.4, 5.6, 9.2], look: [0.05, 0.62, 0.1], fov: 25, lens: 0.06, focus: [-0.3, 0.9, 1.1] })
  const W = 2.5, H = (W * 9) / 16, N = 24
  const pages = await Promise.all(books.map((b) => Promise.all(b.map(picture))))
  const sheet = (map) => {
    const g = new THREE.PlaneGeometry(W, H, N, 1)
    const o = group(mesh(g, mat('#ffffff', { map, side: THREE.FrontSide, roughness: 0.6 })), mesh(g, mat('#e9e1d0', { side: THREE.BackSide })))
    o.userData.g = g; o.children[1].castShadow = false
    return o
  }
  // bends a page around the spine: 0 lies right, 1 lies left
  const bend = (o, k, y0, y1) => {
    const p = o.userData.g.attributes.position, a = Math.PI * k
    let x = 0, y = lerp(y0, y1, k)
    for (let i = 0; i <= N; i++) {
      for (const j of [i, i + N + 1]) { p.setX(j, x); p.setY(j, y) }
      const u = i / N, d = a - Math.sin(a) * 1.15 * (u - 0.32) * (k < 0.5 ? 1 : 0.9)
      x += (Math.cos(d) * W) / N; y += (Math.max(-0.3, Math.sin(d)) * W) / N
    }
    for (let i = 0; i <= N; i++) { p.setZ(i, -H / 2); p.setZ(i + N + 1, H / 2) }
    p.needsUpdate = true; o.userData.g.computeVertexNormals()
  }
  const book = (maps, scale) => {
    const n = maps.length, g = new THREE.Group()
    g.add(at(box(W + 0.1, 0.34, H + 0.08, '#d8cfbd', 0.02), W / 2 + 0.02, 0.17, 0), at(box(W + 0.1, 0.16, H + 0.08, '#d8cfbd', 0.02), -W / 2 - 0.02, 0.08, 0), at(box(0.26, 0.4, H + 0.12, mat(hue, { roughness: 0.5 }), 0.05), 0, 0.17, 0))
    const flat = maps.map((m) => { const o = at(decal(W, H, m), W / 2 + 0.02, 0.346, 0, 0, -Math.PI / 2); g.add(o); return o })
    const blank = at(box(W, 0.02, H, '#efe8da', 0.005), -W / 2 - 0.02, 0.17, 0); g.add(blank)
    const fly = maps.map((m) => { const o = sheet(m); g.add(o); return o })
    g.scale.setScalar(scale); s.add(g)
    return { g, step: (t) => {
      const p = t * n + 0.62, air = 2.2
      flat.forEach((o, i) => { o.visible = i === (Math.floor(p) + 1) % n })
      fly.forEach((o, i) => { const age = (((p - i) % n) + n) % n; o.visible = age < air; if (o.visible) bend(o, smooth(age / air) * 0.98 + 0.01, 0.352, 0.182) })
    } }
  }
  const big = book(pages[0], 1.12), left = book(pages[1], 0.72), right = book(pages[2], 0.72)
  for (const [b, x, y, z, ry, rx] of [[big, -0.15, 0.2, 0.95, 0.1, 0.34], [left, -2.3, 0.16, -2, 0.24, 0.3], [right, 2.15, 0.16, -2.1, -0.1, 0.3]]) { b.g.position.set(x, y, z); b.g.rotation.set(rx, ry, 0, 'YXZ') }
  return { s, update: (t) => { big.step(t); left.step((t + 0.31) % 1); right.step((t + 0.67) % 1) } }
}, { crf: 38 })

// The graph that WF().load_image().wan_i2v().save_video() really builds
card('comfy-workflow-builder', 'AI', 4.6, async ({ nodes, input, output }) => {
  const hue = HUES.AI
  const s = new Studio({ hue, eye: [-1.3, 8.6, 7.8], look: [-0.12, 0.1, 0.12], fov: 25, lens: 0.05, focus: [0.4, 0.3, 0.4] })
  const ids = Object.keys(nodes)
  const level = {}; for (const id of ids) level[id] = Math.max(-1, ...nodes[id].links.map((l) => level[l[1]])) + 1
  const cols = []; ids.forEach((id) => (cols[level[id]] ||= []).push(id))
  const main = new Set(['LoadImage', 'WanImageToVideo', 'KSampler', 'VAEDecode', 'VHS_VideoCombine'])
  // sampler and decoder half a row apart, and every input next to what it feeds
  const at0 = {}, shift = { KSampler: -0.5, VAEDecode: 0.5 }
  for (let i = cols.length - 1; i >= 0; i--) {
    const pull = (id) => { const z = ids.flatMap((x) => nodes[x].links.filter((l) => l[1] === id).map(() => at0[x].z)); return z.length ? z.reduce((a, b) => a + b, 0) / z.length : 0 }
    const c = i ? cols[i] : [...cols[i]].sort((a, b) => pull(a) - pull(b))
    c.forEach((id, k) => { at0[id] = V((i - (cols.length - 1) / 2) * 1.78, 0.17, 1.18 * (shift[nodes[id].type] ?? (k - (c.length - 1) / 2))) })
  }
  const W = 1.34, D = 0.88
  const pic = { [ids[0]]: await picture(input), [ids.at(-1)]: await picture(output) }
  const tiles = ids.map((id) => {
    const key = main.has(nodes[id].type)
    const g = group(box(W, 0.28, D, mat(key ? '#474755' : '#33333e', { roughness: 0.55 }), 0.08))
    if (pic[id]) g.add(at(decal(W - 0.14, D - 0.14, pic[id]), 0, 0.143, 0, 0, -Math.PI / 2))
    else if (nodes[id].type === 'KSampler') g.add(at(decal(W, D, words('KSampler', 58, PAPER, '600 {}px Geist, Segoe UI, sans-serif')), 0, 0.143, 0, 0, -Math.PI / 2))
    else g.add(...[0.62, 0.44].map((w, i) => at(box(W * w, 0.02, 0.075, key ? '#8d8a98' : '#5a5a68', 0.01), -W / 2 + 0.12 + (W * w) / 2, 0.145, -0.16 + i * 0.2)))
    s.add(g); return { g, id }
  })
  const TONE = { model: '#7f86b8', clip: '#8a8a9a', positive: '#8a8a9a', negative: '#8a8a9a', vae: '#a0655f' }
  const plug = (p, c) => s.add(at(ball(0.085, c, 24), p.x, p.y, p.z))
  const cables = ids.flatMap((id) => nodes[id].links.map(([name, from], k) => {
    const n = nodes[id].links.length, a = at0[from].clone().add(V(W / 2, 0.05, 0)), b = at0[id].clone().add(V(-W / 2, 0.05, (k - (n - 1) / 2) * 0.2))
    const c = TONE[name] ? mat(TONE[name], { roughness: 0.5 }) : mat(hue, { roughness: 0.4, emissive: hue, emissiveIntensity: 0.28 })
    const far = a.distanceTo(b) > 1.6, low = V(0, far ? 0.05 : -0.02, 0)
    const o = tube(far ? [a, a.clone().add(V(0.2, 0.04, 0)), V(a.x + 0.55, a.y, lerp(a.z, b.z, 0.12)).add(low), V(b.x - 0.7, b.y, lerp(a.z, b.z, 0.3)).add(low), b.clone().add(V(-0.16, 0.02, 0)), b] : [a, a.clone().add(V(0.16, 0.03, 0)), b.clone().add(V(-0.16, 0.03, 0)), b], TONE[name] ? 0.034 : 0.05, c, 60)
    s.add(o)
    return { o, id, from, k, ends: [plug(a, c), plug(b, c)] }
  }))
  return { s, update: (t) => {
    const off = seg(t, 0.05, 0.2)
    const born = (i) => 0.21 + i * 0.066
    tiles.forEach(({ g, id }, i) => {
      const k = t < 0.22 ? 1 - seg(t, 0.05 + 0.008 * (ids.length - i), 0.2) : lin(t, born(i), born(i) + 0.07)
      const y = t < 0.22 ? (1 - k) * 1.2 : (1 - outBack(k, 1.1)) * 1.3
      g.position.copy(at0[id]).add(V(0, y, 0)); g.scale.setScalar(Math.max(0.001, t < 0.22 ? k : lin(k, 0, 0.5)))
    })
    cables.forEach(({ o, id, k, ends }) => {
      const i = ids.indexOf(id), a = born(i) + 0.05 + k * 0.012, v = t < 0.22 ? 1 - lin(off, 0, 0.45) : smooth(lin(t, a, a + 0.07))
      o.geometry.setDrawRange(0, Math.floor((v * o.geometry.index.count) / 84) * 84)
      o.visible = v > 0.01; ends[0].scale.setScalar(Math.max(0.001, lin(v, 0, 0.1))); ends[1].scale.setScalar(Math.max(0.001, lin(v, 0.9, 1)))
    })
  } }
})

// The film as a block of time, cut where the tool found the cuts
card('scene-cut-detector', 'Video', 4.6, async ({ cuts, frames }) => {
  const hue = HUES.Video
  const s = new Studio({ hue, eye: [5.6, 5, 10.8], look: [0.12, 0.66, 0], fov: 25, lens: 0.05, focus: [-1, 1, 1.6], size: 7 })
  const n = frames.length
  const imgs = await Promise.all(frames.map(image))
  const [W, H] = [imgs[0].width, imgs[0].height]
  const w = 3, h = (w * 9) / 16, len = 4.2
  const edge = [0, ...cuts.map((c) => c.frame_index), n]
  const slabs = edge.slice(1).map((b, i) => {
    const a = edge[i], d = ((b - a) / n) * len
    const top = canvas(W, b - a, (x) => { for (let k = a; k < b; k++) x.drawImage(imgs[k], 0, 1, W, 1, 0, b - 1 - k, W, 1) })
    const side = canvas(b - a, H, (x) => { for (let k = a; k < b; k++) x.drawImage(imgs[k], W - 2, 0, 1, H, k - a, 0, 1, H) })
    const face = canvas(W, H, (x) => x.drawImage(imgs[a], 0, 0))
    const m = (c) => mat('#ffffff', { map: texture(c), roughness: 0.5 })
    const dark = mat('#1c1c24')
    const o = mesh(new THREE.BoxGeometry(w, h, d), [m(side), dark, m(top), dark, m(face), dark])
    s.add(o)
    return { o, a: (a / n) * len, d, i }
  })
  const sheet = mesh(new THREE.PlaneGeometry(w + 0.5, h + 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(hue).multiplyScalar(1.6), transparent: true, opacity: 0.5, side: THREE.DoubleSide }), false)
  s.add(sheet)
  return { s, update: (t) => {
    const scan = lin(t, 0.3, 0.72)
    const back = 1 - seg(t, 0.04, 0.24)
    slabs.forEach((b) => {
      // a cut opens when the sheet has passed it
      const open = edge.slice(1, -1).map((e) => Math.max(back, seg(scan * 1.04, e / n, e / n + 0.16)))
      const mine = open.slice(0, b.i).reduce((x, y) => x + y, 0), all = open.reduce((x, y) => x + y, 0)
      b.o.position.set((mine - all / 2) * 1.2, h / 2 + 0.02, (len + all * 0.5) / 2 - b.a - b.d / 2 - mine * 0.5)
    })
    sheet.visible = scan > 0 && scan < 1
    sheet.position.set(0, h / 2 + 0.05, len / 2 - scan * len)
    sheet.material.opacity = 0.5 * Math.min(1, scan * 12, (1 - scan) * 12)
  } }
})

// A length of film: pictures between two rows of holes. Returns a texture.
const celluloid = (imgs, ph = 300) => {
  const pw = Math.round((ph * 16) / 9), m = Math.round(ph * 0.2), gap = Math.round(ph * 0.06)
  const t = texture(canvas((pw + gap) * imgs.length, ph + 2 * m, (x, w, h) => {
    x.fillStyle = '#1b1a22'; x.fillRect(0, 0, w, h)
    imgs.forEach((im, i) => x.drawImage(im, i * (pw + gap) + gap / 2, m, pw, ph))
    x.globalCompositeOperation = 'destination-out'
    const step = (pw + gap) / 6
    for (let k = 0; k * step < w; k++) for (const y of [m * 0.24, h - m * 0.76]) { x.beginPath(); x.roundRect(k * step + step * 0.28, y, step * 0.44, m * 0.52, m * 0.1); x.fill() }
  }))
  t.userData = { ratio: ((pw + gap) * imgs.length) / (ph + 2 * m), one: (pw + gap) / (ph + 2 * m) }
  return t
}
const film = (map, h, bendBy = () => 0, n = 60) => {
  const w = h * map.userData.ratio, g = new THREE.PlaneGeometry(w, h, n, 1), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), bendBy(p.getX(i) / w + 0.5), -p.getY(i))
  g.computeVertexNormals()
  const o = mesh(g, mat('#ffffff', { map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.38, envMapIntensity: 0.7 }))
  o.userData.w = w
  return o
}

// A real render of the edit server: one shot removed, music ducked under the
// voice. The pegs are the loudness of both in the file that came back.
card('ffmpeg-edit-server', 'Video', 4.2, async ({ parts, voice, music }) => {
  const hue = HUES.Video
  const s = new Studio({ hue, eye: [-1.9, 5.7, 9.6], look: [0, 0.5, 0.25], fov: 25, lens: 0.05, focus: [0, 0.6, 0.6] })
  const H = 1.5
  const [a, b, c] = await Promise.all(parts.map(async (p) => film(celluloid(await Promise.all(p.map(image))), H)))
  const mid = b.userData.w, gap = 0.05
  s.add(a, b, c)
  s.add(at(box(11, 0.14, 2.5, mat('#33333f', { roughness: 0.6 }), 0.06), 0, 0.07, -0.72))
  const n = voice.length, pegs = []
  for (let i = 0; i < n; i++) for (const [row, v, col, z] of [['v', voice, PAPER, 1.55], ['m', music, hue, 2.15]]) {
    const h = 0.08 + 0.85 * v[i], o = s.add(at(box(0.19, h, 0.34, mat(col, { roughness: 0.55 }), 0.05), (i - (n - 1) / 2) * 0.27, h / 2, z))
    pegs.push({ o, i, h })
  }
  const steel = mat('#f1ecfa', { roughness: 0.3, metalness: 0.3 })
  const head = s.add(group(at(box(0.055, 0.055, 4.1, steel, 0.02), 0, 1.2, 0.5), at(box(0.055, 1.2, 0.055, steel, 0.02), 0, 0.6, 2.53), at(box(0.055, 1.2, 0.055, steel, 0.02), 0, 0.6, -1.53)))
  return { s, update: (t) => {
    // still: the shot is lifted out, the ends have closed up
    const back = there(t, 0.08, 0.26, 0.5, 0.72)
    const lift = 1 - back
    const shut = (1 - seg(t, 0.06, 0.18)) + seg(t, 0.62, 0.78)
    const half = (mid / 2) * (1 - shut) + gap * shut
    a.position.set(-half - a.userData.w / 2, 0.16, -0.72); c.position.set(half + c.userData.w / 2, 0.16, -0.72)
    b.position.set(0.12 * lift, 0.165 + 1.55 * lift, -0.72 + 0.1 * lift); b.rotation.set(0.42 * lift, 0, -0.07 * lift)
    const x = -5.6 + 11.2 * ((t + 0.27) % 1)
    head.position.x = x
    pegs.forEach(({ o, h }) => { const k = Math.exp(-((o.position.x - x) ** 2) * 9) * 0.22; o.scale.y = 1 + k; o.position.y = (h * (1 + k)) / 2 })
  } }
})

// The tool's own 4 by 3 grid of the film, and the frame its thumbnail
// strategy picked, standing up out of it
card('video-poster-frames', 'Video', 4.4, async ({ sheet, poster, tile }) => {
  const hue = HUES.Video
  const s = new Studio({ hue, eye: [-2.1, 5.6, 9.6], look: [0.1, 0.86, -0.3], fov: 25.5, lens: 0.055, focus: [0.4, 1, 0] })
  const grid = await picture(sheet), W = 5.7, H = (W * grid.image.height) / grid.image.width
  const paper = at(group(box(W + 0.3, 0.04, H + 0.3, '#16161d', 0.01), at(decal(W, H, grid), 0, 0.022, 0, 0, -Math.PI / 2)), 0, 0.02, 0.75, 0.04)
  s.add(paper)
  const cell = (i) => V(((i % 4) - 1.5) * (W / 4), 0.05, (Math.floor(i / 4) - 1) * (H / 3))
  const loop = Array.from({ length: 41 }, (_, i) => { const a = (i / 38) * TAU - 0.6, r = 1 + 0.05 * Math.sin(a * 2.3) + i * 0.0016; return V(0.8 * r * Math.cos(a), 0, 0.5 * r * Math.sin(a)) })
  const ring = tube(loop, 0.045, mat('#c9b8ff', { emissive: '#b9a2ff', emissiveIntensity: 0.75 }), 120); ring.scale.y = 0.4
  paper.add(ring)
  const PW = 3.9, PH = (PW * 9) / 16
  const print = group(box(PW + 0.2, PH + 0.2, 0.05, PAPER, 0.02), at(decal(PW, PH, await picture(poster)), 0, 0, 0.027))
  s.add(print)
  const hops = [0, 6, 3, 9, 5].filter((i) => i !== tile)
  return { s, update: (t) => {
    // still: the poster stands. It goes back into its cell, the pencil looks around, finds it again
    const k = (1 - seg(t, 0.06, 0.24)) + seg(t, 0.72, 0.9)
    const p = cell(tile).applyAxisAngle(V(0, 1, 0), 0.04).add(V(0, 0.05, 0.75))
    const S0 = W / 4 / (PW + 0.2)
    print.position.lerpVectors(p, V(0.55, 1.36, -1.42), k); print.position.y += 0.6 * 4 * k * (1 - k) * 0.4
    print.rotation.set(lerp(-Math.PI / 2, -0.2, k), lerp(0, -0.12, k), lerp(0.04, 0, k)); print.scale.setScalar(lerp(S0, 1, k))
    const stops = [tile, ...hops, tile], u = lin(t, 0.24, 0.7) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(u))
    ring.position.lerpVectors(cell(stops[i]), cell(stops[i + 1]), smooth((u - i) * 1.5)); ring.position.y = 0.05
  } }
})

// Under the glass: the same frame after the tool's Super 16 script
card('vfx-grain-lavfi', 'Video', 3.2, async ({ clean, graded }) => {
  const hue = HUES.Video
  const s = new Studio({ hue, eye: [0.5, 8.6, 6.4], look: [0, 0.1, 0.12], fov: 25, lens: 0.05, focus: [0.4, 0.75, 0.3], vignette: 0.4 })
  const W = 7.2, H = (W * 9) / 16, base = await picture(clean), film16 = await Promise.all(graded.map(picture))
  s.add(at(group(box(W + 0.36, 0.06, H + 0.36, PAPER, 0.02), at(decal(W, H, base), 0, 0.033, 0, 0, -Math.PI / 2)), 0, 0.03, 0, 0.03))
  const R = 1.36, ZOOM = 1.75
  const g = new THREE.CircleGeometry(R, 96)
  const seen = new THREE.MeshBasicMaterial({ map: film16[0], color: new THREE.Color(1.25, 1.25, 1.25) })
  const lens = new THREE.Group()
  const face = at(mesh(g, seen, false), 0, 0, 0, 0, -Math.PI / 2)
  const metal = mat('#c8c6d2', { metalness: 0.9, roughness: 0.25, envMapIntensity: 1.2 })
  lens.add(face, at(mesh(new THREE.TorusGeometry(R + 0.05, 0.11, 24, 120), metal), 0, 0.02, 0, 0, Math.PI / 2))
  const grip = group(at(cyl(0.09, 0.09, 0.4, metal), 0, 0, 0, 0, 0, Math.PI / 2), at(cyl(0.17, 0.2, 1.5, mat(hue, { roughness: 0.4 })), 0.92, 0, 0, 0, 0, Math.PI / 2), at(ball(0.2, mat(hue, { roughness: 0.4 }), 32), 1.66, 0, 0))
  grip.position.set((R + 0.3) * 0.77, 0, (R + 0.3) * 0.64); grip.rotation.y = -0.69; lens.add(grip)
  const shine = mesh(new THREE.RingGeometry(R * 0.8, R * 0.93, 60, 1, 1.9, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.32 }), false)
  shine.rotation.x = -Math.PI / 2; shine.position.y = 0.02; lens.add(shine)
  s.add(lens)
  const uv = g.attributes.uv, p = g.attributes.position
  return { s, update: (t) => {
    const a = TAU * t, x = -0.12 + 1.12 * Math.cos(a), z = -0.22 - 0.16 * Math.cos(a) + 0.22 * Math.sin(a)
    lens.position.set(x, 0.72, z)
    seen.map = film16[Math.floor(((t % 1) + 1) * 32) % film16.length]
    for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + (x - 0.03 + p.getX(i) / ZOOM) / W, 0.5 - (z - 0.36 - p.getY(i) / ZOOM) / H)
    uv.needsUpdate = true
  } }
})

// The words on the screen were rendered by the tool into our film
card('kinetic-text-ffmpeg', 'Video', 4, async ({ frames, start }) => {
  const hue = HUES.Video
  const s = new Studio({ hue, eye: [-2.1, 2.7, 11], look: [0, 1.95, 0], fov: 25, lens: 0.05, focus: [0, 1.7, 1] })
  const maps = await Promise.all(frames.map(picture))
  const shell = mat('#7f63d6', { roughness: 0.42 }), dark = mat('#201d2b', { roughness: 0.5 })
  const W = 4.5, H = (W * 9) / 16
  s.add(at(box(6.2, 3.2, 1.5, shell, 0.34), 0, 1.98, 0), at(box(4.92, 2.86, 0.2, dark, 0.22), -0.42, 1.98, 0.7))
  const g = new THREE.PlaneGeometry(W, H, 40, 24), p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.09 * (1 - (p.getX(i) / W * 2) ** 2) * (1 - (p.getY(i) / H * 2) ** 2))
  g.computeVertexNormals()
  const screen = new THREE.MeshBasicMaterial({ map: maps[0], color: new THREE.Color(1.3, 1.3, 1.3) })
  s.add(at(mesh(g, screen, false), -0.42, 1.98, 0.81))
  for (const y of [2.75, 2.05]) s.add(at(group(cyl(0.24, 0.27, 0.2, PAPER), at(box(0.05, 0.03, 0.36, dark, 0.01), 0, 0.1, 0)), 2.55, y, 0.82, 0.5, Math.PI / 2))
  for (let i = 0; i < 4; i++) s.add(at(box(0.55, 0.05, 0.04, '#4b3a86', 0.02), 2.55, 1.3 - i * 0.13, 0.76))
  for (const x of [-2.2, 2.2]) s.add(at(cyl(0.13, 0.08, 0.42, dark), x, 0.2, 0.2, 0, 0, x * 0.06))
  for (const d of [-1, 1]) { const top = V(d * 1.05 - 0.3, 4.62, -0.2); s.add(tube([V(-0.3, 3.55, -0.2), top], 0.028, mat('#c8c6d2', { metalness: 0.8, roughness: 0.3 }), 4), at(ball(0.075, mat('#c8c6d2', { metalness: 0.8, roughness: 0.3 }), 20), top.x, top.y, top.z)) }
  return { s, update: (t) => { screen.map = maps[(Math.floor((((t % 1) + 1) % 1) * maps.length + 0.001) + start) % maps.length] } }
})

// Two clips that the library joined in the browser, sewn together
card('webcodecs-mp4-stitcher', 'Video', 4.4, async ({ left, right }) => {
  const hue = HUES.Video
  const s = new Studio({ hue, eye: [-1.5, 5.2, 7.4], look: [0.12, 0.42, 0.05], fov: 25, lens: 0.06, focus: [0.1, 0.4, 0.5] })
  const H = 2.75, wavy = (d) => (u) => 0.5 * Math.max(0, d < 0 ? 0.45 - u : u - 0.55) ** 2 * 6
  const [a, b] = await Promise.all([left, right].map(async (l, i) => film(celluloid(await Promise.all(l.map(image)), 480), H, wavy(i ? 1 : -1))))
  s.add(a, b)
  const thread = mat('#b9a2ff', { roughness: 0.6, emissive: hue, emissiveIntensity: 0.35 })
  const N = 5, zs = Array.from({ length: N }, (_, i) => -1.02 + i * 0.51), w = 0.3
  const loop = (x1, z1, x2, z2) => tube([V(x1, 0, z1), V(lerp(x1, x2, 0.2), 0.075, lerp(z1, z2, 0.2)), V(lerp(x1, x2, 0.8), 0.075, lerp(z1, z2, 0.8)), V(x2, 0, z2)], 0.036, thread, 24)
  const stitches = zs.flatMap((z) => [loop(-w, z - 0.17, w, z + 0.17), loop(w, z - 0.17, -w, z + 0.17)])
  stitches.forEach((o) => { o.position.y = 0.05; s.add(o) })
  const needle = group(lathe([[0, -1.15], [0.045, -0.75], [0.055, 0.6], [0.075, 0.78], [0.05, 0.98], [0, 1.02]], mat('#dcdbe6', { metalness: 0.95, roughness: 0.18, envMapIntensity: 1.5 })))
  s.add(needle)
  const tail = mesh(new THREE.BufferGeometry(), thread); s.add(tail)
  const where = (k) => { // tip of the needle after k half stitches
    const i = clamp(Math.floor(k), 0, 2 * N - 1), f = clamp(k - i), z = zs[Math.floor(i / 2)], odd = i % 2
    const x1 = odd ? w : -w, z1 = z - 0.17, z2 = z + 0.17
    return V(lerp(x1, -x1, smooth(f)), 0.06 + 0.75 * Math.sin(Math.PI * f), lerp(z1, z2, f))
  }
  return { s, update: (t) => {
    const undo = seg(t, 0.06, 0.2), k = t < 0.22 ? 2 * N : lin(t, 0.28, 0.9) * 2 * N
    const part = 0.34 * there(t, 0.08, 0.2, 0.2, 0.3)
    a.position.set(-a.userData.w / 2 - 0.03 - part, 0.04, 0); b.position.set(b.userData.w / 2 + 0.03 + part, 0.045, 0)
    stitches.forEach((o, i) => { const v = t < 0.22 ? 1 - clamp(undo * 1.6 - (1 - i / (2 * N)) * 0.6) : lin(k, i + 0.35, i + 1); o.visible = v > 0.02; o.geometry.setDrawRange(0, Math.floor((v * o.geometry.index.count) / 84) * 84) })
    const rest = V(0.95, 0.95, 1.12), done = Math.max(1 - seg(t, 0.12, 0.28), seg(t, 0.9, 0.99))
    const tip = where(Math.min(k, 2 * N - 0.001)).lerp(rest, done)
    if (t < 0.28) tip.copy(where(0)).lerp(rest, done)
    needle.position.set(tip.x + 0.42, tip.y + 0.82, tip.z + 0.2); needle.rotation.set(0.24, 0, -0.45)
    const eye = V(0, 0.86, 0).applyEuler(needle.rotation).add(needle.position)
    const last = t < 0.22 ? lerp(2 * N, 0, undo) : Math.floor(k), from = where(Math.max(0, last - 0.001)); from.y = 0.06
    const m = from.clone().lerp(eye, 0.5).add(V(0.5, 0.35, 0.25))
    tail.geometry.dispose(); tail.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, from.clone().lerp(m, 0.5).add(V(0.12, -0.18, 0.1)), m, eye]), 40, 0.026, 10)
  } }
})

// Two frames of the source and, for factor 4, the three the model puts between
card('rife-frame-bridge', 'Video', 4.2, ({ between }) => {
  const hue = HUES.Video
  const s = new Studio({ hue, eye: [4.2, 3.7, 10.6], look: [0.3, 1.02, 0], fov: 24.5, lens: 0.05, focus: [0.4, 1.2, 0.6], size: 7 })
  const ts = [0, ...between, 1], W = 2.55, H = (W * 9) / 16 + 0.2
  s.add(at(box(8.2, 0.16, 1.05, mat(GRAPHITE, { roughness: 0.55 }), 0.06), 0, 0.08, 0))
  const plane = (solid) => {
    const m = mat(solid ? '#fff7ea' : '#d9ccff', { side: THREE.DoubleSide, flatShading: true, roughness: 0.7, emissive: solid ? '#000000' : hue, emissiveIntensity: 0.12 })
    const tri = (...v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); return mesh(g, m) }
    const n = [0.62, 0, 0], k = [-0.5, -0.02, 0], kd = [-0.42, -0.26, 0]
    return group(tri(n, k, [-0.56, 0.1, 0.46]), tri(n, [-0.56, 0.1, -0.46], k), tri(n, kd, k))
  }
  const cards = ts.map((v, i) => {
    const solid = v === 0 || v === 1, g = new THREE.Group()
    const x = (v - 0.5) * 6.7
    if (solid) {
      const f = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map((q) => new THREE.Vector2(...q)))
      f.holes.push(new THREE.Path([[-W / 2 + 0.13, -H / 2 + 0.13], [-W / 2 + 0.13, H / 2 - 0.13], [W / 2 - 0.13, H / 2 - 0.13], [W / 2 - 0.13, -H / 2 + 0.13]].map((q) => new THREE.Vector2(...q))))
      g.add(at(cut(f, 0.07, PAPER, 0.012), 0, 0, -0.035))
      const back = at(mesh(new THREE.PlaneGeometry(W - 0.2, H - 0.2), mat('#7fb0dc', { roughness: 0.6 })), 0, 0, -0.03); g.add(back)
    } else {
      const pane = box(W, H, 0.035, new THREE.MeshStandardMaterial({ color: hue, transparent: true, opacity: 0.3, roughness: 0.12, envMapIntensity: 1.4, depthWrite: false }), 0.015); pane.castShadow = false
      const edge = glow(hue, 1.05)
      for (const [w, h, px, py] of [[W, 0.028, 0, H / 2], [W, 0.028, 0, -H / 2], [0.028, H, W / 2, 0], [0.028, H, -W / 2, 0]]) { const e = at(box(w, h, 0.04, edge, 0.01), px, py, 0); e.castShadow = false; g.add(e) }
      g.add(pane)
    }
    const fly = plane(solid)
    fly.position.set(lerp(-0.5, 0.5, v), lerp(-0.28, 0.32, v) + 0.12 * Math.sin(Math.PI * v), 0.2)
    fly.rotation.set(0.55, -0.12, lerp(0.42, 0.12, v)); fly.scale.setScalar(1.05)
    g.add(fly)
    s.add(g)
    return { g, x, solid, fly, i }
  })
  return { s, update: (t) => cards.forEach(({ g, x, solid, fly, i }) => {
    const a = 0.34 + (i - 1) * 0.1
    const k = solid ? 1 : t < 0.25 ? 1 - seg(t, 0.05 + i * 0.02, 0.17 + i * 0.02) : outBack(lin(t, a, a + 0.13), 1.5)
    g.position.set(x, 0.18 + H / 2 - (1 - k) * (H + 0.2), 0); g.rotation.y = 0.92
    g.visible = k > 0.02
    // then the flight plays through all five
    const u = lin(t, 0.7, 0.95) * 6.4 - 0.7, b = Math.exp(-((u - i) ** 2) * 2.2) * (t > 0.69 && t < 0.97 ? 1 : 0)
    fly.position.z = 0.2 + 0.34 * b; fly.scale.setScalar(1.05 + 0.2 * b)
  }) }
})

// A plant captured as splats; the tool's box throws the floaters out
const cactus = () => {
  const green = '#3f9a5f', deep = '#2f7d50'
  const rib = (r, h, c) => { // a ribbed column with a round top
    const g = new THREE.CapsuleGeometry(r, h, 24, 96); const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.09 * Math.cos(a * 11); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    g.computeVertexNormals(); return mesh(g, c)
  }
  const arm = (side, y, up) => group(at(rib(0.17, 0.34, deep), side * 0.52, y, 0, 0, 0, Math.PI / 2), at(rib(0.17, up, green), side * 0.74, y + up / 2 + 0.03, 0))
  const petals = (x, y, z, c) => { const g = at(new THREE.Group(), x, y, z); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const p = at(ball(0.1, c, 16), 0.1 * Math.cos(a), 0.05, 0.1 * Math.sin(a)); p.scale.set(1, 0.6, 1); p.userData = { dense: 2, size: 0.6 }; g.add(p) } const m = at(ball(0.06, '#ffd166', 12), 0, 0.11, 0); m.userData = { dense: 1.5, size: 0.5 }; g.add(m); return g }
  const pot = lathe([[0, 0], [0.5, 0], [0.64, 0.62], [0.72, 0.62], [0.74, 0.8], [0.64, 0.8], [0.6, 0.7], [0, 0.7]], '#d9764a')
  return group(pot, at(rib(0.36, 1.05, green), 0, 1.45, 0), arm(-1, 1.35, 0.5), arm(1, 1.12, 0.36), petals(0, 2.32, 0, '#ff6f91'), petals(-0.74, 2.05, 0, '#ff9fb2'))
}
const plantCloud = () => {
  const list = sampleSplats(cactus(), 15000)
  const r = rng(21)
  for (let i = 0; i < 800; i++) { // what a capture leaves in the air around the subject
    const d = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(1.75 + 1.3 * r())
    const p = V(d.x * 1.35, 1.3 + d.y * 1.15, d.z)
    const c = new THREE.Color(['#8fa8a0', '#c9b79a', '#7f8fa6', '#b7c9b0'][Math.floor(r() * 4)]).multiplyScalar(0.35 + 0.5 * r())
    const k = 0.03 + 0.1 * r() ** 2
    list.push({ p, n: V(r() - 0.5, r() - 0.5, r() + 0.4).normalize(), c, s: [k * (0.6 + r()), k * (0.6 + r())], o: 0.25 + 0.45 * r() })
  }
  return list
}
card('splat-trimmer', '3D', 4.2, ({ kept, box: [lo, hi] }) => {
  const hue = HUES['3D']
  const s = new Studio({ hue, eye: [3, 3.1, 8.4], look: [0, 1.3, 0], fov: 25, lens: 0.05 })
  const list = plantCloud()
  const keep = new Set(kept)
  list.forEach((p, i) => { p.e = [keep.has(i) ? 1 : 0, (i * 0.618) % 1, 0, 0] })
  const cloud = splatMesh(list)
  // the floaters outside the box drift off and fade
  cloud.material.vertexShader = cloud.material.vertexShader.replace('MOVE', 'if (extra.x < .5) { float a = clamp((time - extra.y * .35) / .5, 0., 1.); a = a * a * (3. - 2. * a); p += normalize(pos - vec3(0., 1.3, 0.)) * a * 1.4; k *= 1. - a; }')
  s.add(cloud)
  const shade = cactus(); shade.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); o.receiveShadow = false } }); s.add(shade)
  const frame = new THREE.Group(), bar = glow(hue, 1.15)
  const edges = Array.from({ length: 12 }, () => { const m = mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 10), bar, false); frame.add(m); return m })
  const knobs = Array.from({ length: 8 }, () => { const m = box(0.09, 0.09, 0.09, bar, 0.015); m.castShadow = false; frame.add(m); return m })
  s.add(frame)
  const setBox = (a, b) => {
    const c = (i) => V(i & 1 ? b.x : a.x, i & 2 ? b.y : a.y, i & 4 ? b.z : a.z)
    let k = 0
    for (let i = 0; i < 8; i++) { knobs[i].position.copy(c(i)); for (const bit of [1, 2, 4]) if (!(i & bit)) { const p = c(i), q = c(i | bit), e = edges[k++]; e.position.copy(p).lerp(q, 0.5); e.scale.y = p.distanceTo(q); e.quaternion.setFromUnitVectors(V(0, 1, 0), q.sub(p).normalize()) } }
  }
  const LO = V(...lo), HI = V(...hi), wideLo = V(-3.4, 0.03, -2.4), wideHi = V(3.4, 3.7, 2.4)
  LO.y = Math.max(LO.y, 0.03)
  return { s, update: (t, seed) => {
    // still: the box is tight, half of the floaters are gone
    const u = (t + 0.52) % 1
    const k = seg(u, 0.08, 0.4) * (1 - seg(u, 0.86, 1))
    setBox(wideLo.clone().lerp(LO, k), wideHi.clone().lerp(HI, k))
    cloud.material.uniforms.time.value = lin(u, 0.36, 0.72) * 0.9 * (1 - seg(u, 0.88, 1))
    cloud.material.uniforms.seed.value = seed
    s.eyeNow = V(3 + 0.4 * Math.sin(TAU * t), 3.1, 8.4)
  } }
}, { crf: 40 })

// The 21 points a hand tracker returns steer the runner on its three lanes
const HAND = [[0, 0], [0.38, 0.2], [0.68, 0.48], [0.9, 0.78], [1.06, 1.06], [0.36, 1.05], [0.46, 1.5], [0.51, 1.79], [0.55, 2.04], [0.1, 1.12], [0.13, 1.65], [0.14, 1.99], [0.15, 2.28], [-0.15, 1.06], [-0.21, 1.55], [-0.25, 1.87], [-0.28, 2.12], [-0.38, 0.92], [-0.52, 1.28], [-0.6, 1.51], [-0.67, 1.72]]
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]]
card('handflow-3d', '3D', 4.2, () => {
  const hue = HUES['3D']
  const s = new Studio({ hue, eye: [-2.7, 4.6, 10.6], look: [0.42, 1.75, 0], fov: 26, lens: 0.05, focus: [0, 1.6, 0.4], size: 7 })
  const lane = 1.3, len = 6
  const base = s.add(at(box(lane * 3 + 0.5, 0.26, len, mat('#2d2d38', { roughness: 0.6 }), 0.1), 0, 0.13, 0.5)); base.receiveShadow = true
  const strips = [-1, 0, 1].map((i) => s.add(at(box(lane - 0.12, 0.05, len - 0.24, mat('#454554', { roughness: 0.55, emissive: hue, emissiveIntensity: 0 }), 0.02), i * lane, 0.27, 0.5)))
  const coin = mat('#ffd166', { metalness: 0.55, roughness: 0.3, envMapIntensity: 1 }), block = mat(ROSE, { roughness: 0.55 })
  // what comes down the lanes in one loop: lane, place, kind. It reaches the runner
  // at MEET - place: coins while he is on their lane, blocks while he is not
  const things = [[1, 0.55, 1], [1, 0.63, 1], [1, 0.71, 1], [1, 0.2, 0], [-1, 0.18, 1], [-1, 0.32, 1], [-1, 0.62, 0], [-1, 0.8, 0], [0, 0.87, 1], [0, 0.935, 1], [0, 0, 1], [0, 0.25, 0]].map(([l, z, c]) => {
    const o = c ? group(at(cyl(0.25, 0.25, 0.07, coin, 40), 0, 0, 0, 0, Math.PI / 2)) : box(0.86, 0.62, 0.42, block, 0.07)
    s.add(o); return { o, l, z, c }
  })
  const runner = s.add(mesh(new THREE.CapsuleGeometry(0.29, 0.5, 12, 32), mat(hue, { roughness: 0.35 })))
  const hand = new THREE.Group(), bone = mat(PAPER, { roughness: 0.5 }), joint = mat(hue, { roughness: 0.25, emissive: hue, emissiveIntensity: 0.18 })
  const P = HAND.map(([x, y]) => V(x, y, 0.16 * Math.sin(y * 1.1)))
  BONES.forEach(([a, b]) => hand.add(tube([P[a], P[b]], 0.062, bone, 2)))
  P.forEach((p, i) => hand.add(at(ball(i === 0 ? 0.15 : [4, 8, 12, 16, 20].includes(i) ? 0.125 : 0.105, joint, 28), p.x, p.y, p.z)))
  hand.scale.setScalar(1.12); s.add(hand)
  // right, left, middle, right: the palm leads and the runner follows
  const path = (t) => { t = ((t % 1) + 1) % 1; return t < 0.5 ? lerp(1, -1, seg(t, 0.16, 0.34)) : t < 0.8 ? lerp(-1, 0, seg(t, 0.52, 0.66)) : lerp(0, 1, seg(t, 0.82, 0.96)) }
  return { s, update: (t) => {
    const h = path(t + 0.035), r = path(t)
    hand.position.set(h * lane * 1.02, 1.12 + 0.05 * Math.sin(TAU * t), -2.35); hand.rotation.set(-0.12, -0.22, -0.16 * h - 0.6 * (h - r))
    runner.position.set(r * lane, 0.88 + 0.045 * Math.abs(Math.sin(TAU * t * 6)), 1.5); runner.rotation.z = -0.45 * (h - r)
    strips.forEach((m, i) => { m.material.emissiveIntensity = 0.34 * clamp(1 - Math.abs(r - (i - 1)) * 1.6) })
    const MEET = 0.684
    things.forEach(({ o, l, z, c }) => {
      const u = (((z + t) % 1) + 1) % 1, at0 = lerp(-2.4, 3.3, u), taken = c && at0 > 1.5 && Math.abs(path(MEET - z) - l) < 0.5
      o.position.set(l * lane, c ? 0.68 : 0.62, at0); o.scale.setScalar(Math.max(0.001, lin(u, 0, 0.05) * (1 - lin(u, 0.95, 1)) * (taken ? 0 : 1)))
      if (c) o.rotation.y = TAU * (t * 2 + z * 1.5) 
    })
  } }
})

// A toadstool that arrives in byte ranges and then stays under glass
const toadstool = () => {
  const cap = (r, x, y, z, tilt) => {
    const g = at(new THREE.Group(), x, y, z, 0, 0, tilt)
    g.add(lathe([[0, 0.72 * r], [0.35 * r, 0.68 * r], [0.7 * r, 0.48 * r], [0.95 * r, 0.14 * r], [r, 0], [0.9 * r, -0.04 * r]], '#e23d3d', 48))
    const under = lathe([[0.94 * r, -0.03 * r], [0.5 * r, 0.05 * r], [0.16 * r, 0.02 * r]], mat('#f4e4cb', { side: THREE.DoubleSide }), 48); g.add(under)
    const R = rng(Math.round(r * 100))
    for (let i = 0; i < 15; i++) { const a = i * 2.4, q = 0.16 + 0.72 * Math.sqrt((i + 0.4) / 15), yy = 0.72 * r * Math.sqrt(1 - (q * 0.98) ** 2); const o = at(ball((0.07 + 0.05 * R()) * r, '#fff6e6', 12), q * r * Math.cos(a), yy, q * r * Math.sin(a)); o.scale.y = 0.5; o.userData = { dense: 2.4, size: 0.6 }; g.add(o) }
    return g
  }
  const stem = (r, h, x, z, tilt) => at(lathe([[0, 0], [r * 1.35, 0], [r * 1.25, 0.12 * h], [r, 0.4 * h], [r * 0.9, h]], '#f4e8d2', 32), x, 0.1, z, 0, 0, tilt)
  const moss = at(ball(1.05, '#4f9a55', 40), 0, 0, 0); moss.scale.set(1, 0.2, 1)
  const r = rng(8), grass = Array.from({ length: 46 }, () => { const a = r() * TAU, d = 0.35 + 0.6 * r(), h = 0.25 + 0.4 * r(); const o = at(cyl(0.004, 0.035, h, r() < 0.5 ? '#6fbf62' : '#3f8a4c', 6), d * Math.cos(a), 0.1 + h / 2, d * Math.sin(a), 0, 0.3 * (r() - 0.5), 0.3 * (r() - 0.5)); o.userData = { dense: 1.6, size: 0.6 }; return o })
  return group(moss, stem(0.2, 1.35, 0, 0, 0.04), cap(0.86, -0.06, 1.38, 0, 0.06), stem(0.11, 0.66, 0.62, 0.3, -0.16), cap(0.4, 0.74, 0.74, 0.3, -0.2), grass)
}
const toadstoolCloud = () => sampleSplats(toadstool(), 16000, 9)
const rimGlass = (color, k = 1) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color).multiplyScalar(k) } },
  vertexShader: 'varying vec3 n, p; void main() { n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(position, 1.); p = q.xyz; gl_Position = projectionMatrix * q; }',
  fragmentShader: `uniform vec3 c; varying vec3 n, p; void main() { vec3 m = normalize(n), v = normalize(-p); if (dot(m, v) < 0.) m = -m; float f = pow(1. - abs(dot(m, v)), 2.6); vec3 h = normalize(v + normalize(vec3(-.55, .62, .55))); float g = pow(max(dot(m, h), 0.), 260.) * 2.2; gl_FragColor = vec4(c * (f * .75 + .012) + vec3(g), 1.); }`,
})
card('gaussian-splat-cache', '3D', 4.6, ({ chunks }) => {
  const hue = HUES['3D']
  const s = new Studio({ hue, eye: [-1.7, 3.5, 9.6], look: [0.55, 1.42, 0], fov: 25, lens: 0.05, focus: [0, 1.5, 0.6] })
  const list = toadstoolCloud(), n = chunks.length
  const r = rng(4)
  // splat i sits at byte 32 i of the file, so its range tells when it arrives
  list.forEach((p, i) => { p.e = [chunks.findIndex((c) => i * 32 <= c.end) / n, r(), r(), r()]; p.p.y += 0.36 })
  const cloud = splatMesh(list)
  cloud.material.vertexShader = cloud.material.vertexShader.replace('MOVE', `
    float a = clamp((time - extra.x * .66 - extra.y * .1) / .26, 0., 1.); a = a * a * (3. - 2. * a);
    float w = (1. - a);
    vec3 from = vec3(6.2, 3.1, -.6) + (extra.yzw - .5) * vec3(1.6, .5, .5);
    vec3 over = vec3(1.6, 3.9, .2) + (extra.zwy - .5) * vec3(1., .5, .6);
    p = from * w * w + over * 2. * w * a + pos * a * a;
    k *= time < extra.x * .66 + extra.y * .1 ? 0. : 1.; `)
  s.add(cloud)
  s.add(at(lathe([[0, 0], [1.72, 0], [1.76, 0.06], [1.72, 0.26], [1.6, 0.34], [0, 0.34]], mat('#5a4636', { roughness: 0.5 })), 0, 0, 0))
  const shade = toadstool(); shade.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); o.receiveShadow = false } }); shade.position.y = 0.36; s.add(shade)
  const jar = lathe([[1.5, 0], [1.5, 0.03], ...Array.from({ length: 49 }, (_, i) => { const a = (i / 48) * (Math.PI / 2); return [1.45 * Math.cos(a) ** 0.8, 1.35 + 1.45 * Math.sin(a)] })], rimGlass('#dffff0', 1), 96); jar.castShadow = false; jar.receiveShadow = false
  const knob = at(ball(0.15, rimGlass('#dffff0', 1.4), 32), 0, 3.27, 0); knob.castShadow = false
  jar.position.y = 0.34; s.add(jar, knob)
  return { s, update: (t, seed) => {
    // still: two thirds are here. Then the rest, a rest, and a new visitor
    const u = (t + 0.4) % 1, m = cloud.material.uniforms
    m.time.value = u < 0.9 ? lin(u, 0, 0.72) * 1.05 : 1.05; m.grow.value = 1 - seg(u, 0.9, 0.99); m.seed.value = seed
    shade.visible = m.time.value > 0.45 && m.grow.value > 0.5
  } }
}, { crf: 43 })

// The component itself plays our film; the wheel on the side is the scroll
card('scroll-cinematic-hero', 'Frontend', 4.2, async ({ screens }) => {
  const hue = HUES.Frontend
  const s = new Studio({ hue, eye: [2.2, 2.9, 10.2], look: [0.28, 1.72, 0], fov: 25, lens: 0.05, focus: [0, 1.7, 0.5] })
  const maps = await Promise.all(screens.map(picture))
  const W = 5.5, H = (W * 9) / 16
  const shell = mat('#ece6ea', { roughness: 0.45 })
  const win = group(box(W + 0.24, H + 0.62, 0.34, shell, 0.16))
  const view = mat('#000000', { emissive: '#ffffff', emissiveMap: maps[0], roughness: 0.3, emissiveIntensity: 1.12, envMapIntensity: 0.4 })
  win.add(at(mesh(new THREE.PlaneGeometry(W, H), view, false), 0, -0.19, 0.172))
  ;[ROSE, '#f6b23c', '#34d399'].forEach((c, i) => win.add(at(ball(0.075, c, 20), -W / 2 + 0.16 + i * 0.25, H / 2 + 0.06, 0.17)))
  win.rotation.x = -0.09; win.position.set(-0.35, H / 2 + 0.36, 0)
  s.add(win, at(box(3.4, 0.16, 1.5, shell, 0.07), -0.35, 0.08, 0))
  const wheel = new THREE.Group(), R = 0.86
  wheel.add(cyl(R, R, 0.5, mat(hue, { roughness: 0.42 }), 96))
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; wheel.add(at(box(0.075, 0.46, 0.09, mat('#d94f95', { roughness: 0.5 }), 0.03), R * Math.cos(a), 0, R * Math.sin(a), -a)) }
  for (const d of [-1, 1]) wheel.add(at(cyl(R * 0.55, R * 0.62, 0.06, mat('#fbe3ef', { roughness: 0.4 }), 64), 0, d * 0.27, 0))
  const hold = at(new THREE.Group(), 3.35, 1.62, 0.35, 0, 0, Math.PI / 2); hold.add(wheel); s.add(hold)
  s.add(at(box(0.2, 1.7, 0.42, shell, 0.08), 3.0, 0.86, 0.35), at(box(1.1, 0.16, 1.2, shell, 0.07), 3.3, 0.08, 0.35), at(cyl(0.12, 0.12, 0.9, shell), 3.3, 1.62, 0.35, 0, 0, Math.PI / 2))
  return { s, update: (t) => {
    const p = 0.5 + 0.5 * Math.sin(TAU * t - 0.55)
    view.emissiveMap = maps[Math.round(p * (maps.length - 1))]
    wheel.rotation.y = p * 5
  } }
})

// One key, one provider: every open tab unlocks at the same moment
card('vault-context-react', 'Frontend', 4.2, () => {
  const hue = HUES.Frontend
  const s = new Studio({ hue, eye: [-1.5, 3, 11], look: [0, 1.52, 0], fov: 25, lens: 0.055, focus: [0, 1.5, 1.1] })
  const steel = mat('#d8d6e0', { metalness: 0.9, roughness: 0.24, envMapIntensity: 1.3 })
  const W = 2.85, H = 2.35
  const content = [['#ffd9ea', '#f472b6', '#fbb6d5'], ['#fff1f7', '#f472b6', '#f9a8cf'], ['#ffd9ea', '#f472b6', '#fbb6d5']]
  const tab = (x, z, ry, k, colors, i) => {
    const g = at(group(box(W, H, 0.22, mat('#3a3440', { roughness: 0.5 }), 0.13)), x, H * k / 2 + 0.02, z, ry); g.scale.setScalar(k)
    for (let j = 0; j < 3; j++) g.add(at(ball(0.055, '#8a7f8e', 16), -W / 2 + 0.24 + j * 0.19, H / 2 - 0.2, 0.11))
    const page = mat('#1c1820', { roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0 })
    page.emissiveMap = texture(canvas(660, 460, (c, w, h) => {
      c.fillStyle = colors[0]; c.fillRect(0, 0, w, h)
      c.fillStyle = colors[1]; c.beginPath(); c.roundRect(36, 36, i === 1 ? 250 : 588, i === 1 ? 388 : 150, 20); c.fill()
      c.fillStyle = colors[2]; (i === 1 ? [[322, 36, 302, 90], [322, 150, 302, 90], [322, 264, 302, 160]] : [[36, 212, 280, 212], [344, 212, 280, 96], [344, 328, 280, 96]]).forEach((q) => { c.beginPath(); c.roundRect(...q, 20); c.fill() })
    }))
    g.add(at(mesh(new THREE.PlaneGeometry(W - 0.26, H - 0.55), page, false), 0, -0.14, 0.114))
    // the padlock
    const lock = at(new THREE.Group(), 0, -0.22, 0.42)
    lock.add(box(0.98, 0.82, 0.36, mat(hue, { roughness: 0.38 }), 0.13), at(cyl(0.12, 0.12, 0.03, '#3a1226', 32), 0, 0.06, 0.185, 0, Math.PI / 2), at(box(0.085, 0.26, 0.03, '#3a1226', 0.02), 0, -0.1, 0.185))
    const bow = Array.from({ length: 25 }, (_, q) => { const a = Math.PI * (q / 24); return V(0.29 * Math.cos(a), 0.42 + 0.29 * Math.sin(a), 0) })
    const shackle = at(new THREE.Group(), -0.29, 0.3, 0); const arc = tube([V(0.29, -0.05, 0), ...bow, V(-0.29, 0.1, 0), V(-0.29, -0.3, 0)], 0.072, steel, 90); arc.position.x = 0.29; shackle.add(arc)
    lock.add(shackle); g.add(lock); s.add(g)
    return { page, shackle, lock }
  }
  const tabs = [tab(-2.55, -0.95, 0.24, 1, content[0], 0), tab(2.55, -0.95, -0.24, 1, content[2], 2), tab(0, 0.35, 0, 1.12, content[1], 1)]
  const gold = mat('#f3c35b', { metalness: 0.85, roughness: 0.28, envMapIntensity: 1.2 })
  const key = group(at(mesh(new THREE.TorusGeometry(0.24, 0.07, 18, 48), gold), 0, 0, 1.05), at(cyl(0.055, 0.055, 0.95, gold), 0, 0, 0.34, 0, Math.PI / 2), at(box(0.05, 0.2, 0.1, gold, 0.01), 0, -0.13, -0.02), at(box(0.05, 0.15, 0.08, gold, 0.01), 0, -0.11, 0.15))
  key.children[0].rotation.y = Math.PI / 2; key.children[0].scale.set(1.15, 1.15, 1); key.scale.setScalar(1.25)
  s.add(key)
  return { s, update: (t) => {
    // still: open. A logout locks them all, the key opens them all
    const open = 1 - seg(t, 0.08, 0.17) + outBack(lin(t, 0.6, 0.7), 1.8) * (t > 0.3 ? 1 : 0)
    const lit = 1 - seg(t, 0.1, 0.2) + seg(t, 0.62, 0.74)
    tabs.forEach(({ page, shackle }) => { shackle.position.y = 0.3 + 0.2 * clamp(open * 1.6, 0, 1.1); shackle.rotation.y = -2.5 * clamp(open * 1.6 - 0.6); page.emissiveIntensity = 0.02 + 0.66 * lit })
    const away = 1 - seg(t, 0.24, 0.42) + seg(t, 0.76, 0.94), turn = seg(t, 0.47, 0.58) - seg(t, 0.7, 0.78)
    const c = tabs[2].lock.getWorldPosition(V())
    key.position.set(c.x + 0.95 * away, c.y - 0.02 - 0.52 * away, c.z + 0.28 + 0.75 * away); key.rotation.set(0.25 * away, 1.15 * away, -Math.PI / 2 * turn)
  } }
})

// The component's own chapters on a reel that stops at each one
card('gsap-chapter-reel', 'Frontend', 4.8, async ({ chapters }) => {
  const hue = HUES.Frontend
  const s = new Studio({ hue, eye: [-3.3, 3.5, 11.4], look: [0, 1.98, 0], fov: 25, lens: 0.05, focus: [0, 2, 1.8], size: 7 })
  const maps = await Promise.all(chapters.map(picture))
  const W = 4.3, H = (W * 9) / 16, n = 6, a = Math.PI / n, in0 = (H + 0.2) / 2 / Math.tan(a)
  const drum = at(new THREE.Group(), 0, 2.12, 0); drum.scale.setScalar(0.8)
  const skin = mat('#3a2f3b', { roughness: 0.5 })
  for (let i = 0; i < n; i++) {
    const f = new THREE.Group(); f.rotation.x = (i / n) * TAU
    const map = maps[i % maps.length]
    f.add(at(box(W + 0.22, H + 0.12, 0.14, skin, 0.06), 0, 0, in0 - 0.07), at(mesh(new THREE.PlaneGeometry(W, H - 0.02), mat('#000000', { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 1.25, roughness: 0.35, envMapIntensity: 0.3 }), false), 0, 0, in0 + 0.003))
    drum.add(f)
  }
  const hex = (r) => poly(Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]))
  for (const d of [-1, 1]) {
    const cap = at(cut(hex(in0 / Math.cos(a) + 0.04), 0.14, mat(hue, { roughness: 0.42 }), 0.04), d * (W / 2 + 0.16) - (d < 0 ? 0.14 : 0), 0, 0, Math.PI / 2)
    drum.add(cap, at(cyl(0.42, 0.42, 0.14, '#fbe3ef'), d * (W / 2 + 0.36), 0, 0, 0, 0, Math.PI / 2))
    s.add(at(box(0.24, 2.3, 0.7, mat('#ece6ea', { roughness: 0.45 }), 0.1), d * 2.22, 1.1, 0), at(box(0.55, 0.18, 2.6, mat('#ece6ea', { roughness: 0.45 }), 0.08), d * 2.22, 0.09, 0))
  }
  s.add(drum)
  return { s, update: (t) => {
    const u = (((t % 1) + 1) % 1) * 3, i = Math.floor(u), f = u - i
    drum.rotation.x = ((i + outBack(lin(f, 0.42, 1), 0.9)) / n) * -TAU
  } }
})

// ── In the browser ──────────────────────────────────────────────────────────

if (typeof window !== 'undefined') {
  let now
  const raw = (s) => [...s.p.toArray(), ...s.s, Math.min(...s.s) * 0.2, s.c.r, s.c.g, s.c.b, s.o]
  window.studio = {
    async open(kind, id, data = {}) {
      await Promise.all(['700 40px Geist', '600 40px Geist', '500 40px "Geist Mono"', 'italic 40px "Instrument Serif"'].map((f) => document.fonts.load(f).catch(() => {})))
      now = kind === 'film' ? SHOTS[id](data) : await CARDS[id].build(data)
    },
    frame(t, step, w, h, n) {
      now.s.step = step
      return now.s.render(now.update, t, w, h, n).toDataURL('image/png')
    },
    plant: () => plantCloud().map(raw),
    toadstool: () => toadstoolCloud().map(raw),
  }
}

// ── In Node ─────────────────────────────────────────────────────────────────

async function main() {
  const { execFileSync } = await import('node:child_process')
  const fs = await import('node:fs')
  const os = await import('node:os')
  const path = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const { createRequire } = await import('node:module')
  const { chromium } = await import('playwright')
  const esbuild = await import('esbuild')

  const SELF = fileURLToPath(import.meta.url)
  const ROOT = path.resolve(path.dirname(SELF), '..')
  const OUT = path.join(ROOT, 'public', 'cards', 'repos')
  const REPOS = path.resolve(process.env.REPOS || path.join(ROOT, '..', 'github'))
  const FFMPEG = process.env.FFMPEG || 'ffmpeg'
  const FFPROBE = process.env.FFPROBE || 'ffprobe'
  const PYTHON = process.env.PYTHON || 'python'
  const FONT = process.env.FONT || 'C:/Windows/Fonts/seguibl.ttf' // for the words in kinetic-text-ffmpeg
  const FPS = 20
  const WORK = process.env.WORK || fs.mkdtempSync(path.join(os.tmpdir(), 'repo-cards-'))
  const work = (...p) => path.join(WORK, ...p)
  for (const d of [OUT, WORK, process.env.MASTERS].filter(Boolean)) fs.mkdirSync(d, { recursive: true })
  const run = (cmd, args, o = {}) => execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'], ...o })
  const ffmpeg = (args) => run(FFMPEG, ['-y', '-loglevel', 'error', ...args])
  // The checkouts are only read: no bytecode is written into them
  const python = (repo, args) => run(PYTHON, ['-B', ...args], { env: { ...process.env, PYTHONPATH: path.join(REPOS, repo, 'src'), PYTHONIOENCODING: 'utf-8', NO_COLOR: '1' } })
  const save = (file, dataUrl) => fs.writeFileSync(file, Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'))
  const kb = (f) => Math.round(fs.statSync(f).size / 102.4) / 10
  const once = async (file, make) => { if (!fs.existsSync(file)) await make(file); return file }

  const js = (await esbuild.build({ entryPoints: [SELF], bundle: true, write: false, format: 'iife', external: ['node:*', 'playwright', 'esbuild'], define: { 'import.meta.url': '""' }, logLevel: 'error' })).outputFiles[0].text
  const browser = await chromium.launch({ channel: 'chrome' })
  const ctx = await browser.newContext({ viewport: { width: 800, height: 450 } })
  const serve = (r) => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname)
    if (p === '/') return r.fulfill({ contentType: 'text/html', body: '<!doctype html><link href="https://fonts.googleapis.com/css2?family=Geist:wght@600;700;800&family=Geist+Mono:wght@500&family=Instrument+Serif:ital@0;1&display=block" rel="stylesheet">' })
    return r.fulfill({ path: work(p) })
  }
  await ctx.route('https://studio/**', serve)
  const open = async (kind, id, data) => {
    const page = await ctx.newPage()
    page.on('pageerror', (e) => console.log(`${id}: ${e.message}`))
    await page.goto('https://studio/')
    await page.addScriptTag({ content: js })
    await page.evaluate(([k, i, d]) => window.studio.open(k, i, d), [kind, id, data])
    return page
  }
  const frame = (page, ...a) => page.evaluate((x) => window.studio.frame(...x), a)

  // The film: PNG frames, a video, and small frames for textures
  const filmed = () => once(work('film.mp4'), async (file) => {
    let i = 0
    for (const d of ['film', 'film-s']) fs.mkdirSync(work(d), { recursive: true })
    for (const [shot, n] of Object.entries(FILM)) {
      const page = await open('film', shot)
      for (let k = 0; k < n; k++) save(work('film', `${String(i++).padStart(4, '0')}.png`), await frame(page, k / n, 1 / n, 1280, 720, 48))
      await page.close()
    }
    ffmpeg(['-framerate', String(FILM_FPS), '-i', work('film', '%04d.png'), '-vf', 'scale=320:180:flags=lanczos', '-q:v', '3', work('film-s', '%04d.jpg')])
    ffmpeg(['-framerate', String(FILM_FPS), '-i', work('film', '%04d.png'), '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', file])
  })

  // The checkouts are TypeScript; bundled into the work folder they run as they are
  const jsx = { bundle: true, logLevel: 'error', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } }
  const nodeBundle = async (repo, entry) => {
    const outfile = work('bundles', `${repo}.cjs`)
    await esbuild.build({ ...jsx, stdin: { contents: entry.includes(' ') ? entry : `export * from './${entry}'`, resolveDir: path.join(REPOS, repo), loader: 'ts' }, outfile, format: 'cjs', platform: 'node' })
    return createRequire(import.meta.url)(outfile)
  }
  const webBundle = async (repo, contents) => (await esbuild.build({ ...jsx, stdin: { contents, resolveDir: path.join(REPOS, repo), loader: 'tsx' }, write: false, format: 'iife', platform: 'browser' })).outputFiles[0].text
  // 32 bytes a splat: position, size, colour, turn
  const splatFile = (list) => {
    const buf = Buffer.alloc(list.length * 32)
    list.forEach((s, i) => {
      s.slice(0, 6).forEach((v, k) => buf.writeFloatLE(v, i * 32 + k * 4))
      s.slice(6, 10).forEach((v, k) => buf.writeUInt8(clamp(Math.round(v * 255), 0, 255), i * 32 + 24 + k))
      ;[255, 128, 128, 128].forEach((v, k) => buf.writeUInt8(v, i * 32 + 28 + k))
    })
    return buf
  }

  // What the tools themselves make of it
  const TOOLS = {
    'realism-prompt-engine': () => JSON.parse(python('realism-prompt-engine', ['-c', `import json
from realism_prompt import list_presets, RequestOptions
from realism_prompt.fallback import synthesize
o = dict(lens="35mm_anamorphic", lighting="neon_night", grain="super8_grain", tone="neon_cyberpunk", motion="vehicle_mount")
r = synthesize("a man on a motorcycle at night", RequestOptions(**o))
p = list_presets(); p["lens"] = p.pop("lenses")
print(json.dumps(dict(presets=p, chosen={k: getattr(r.breakdown, k).split(":")[0] for k in o})))`])),
    'rag-cinematic': () => ({ scenes: JSON.parse(python('rag-cinematic', ['-c', `import sys, json
from rag_cinematic.parsers.fountain import parse
print(json.dumps([dict(heading=s.heading, body=s.body) for s in parse(sys.argv[1])]))`, path.join(REPOS, 'rag-cinematic', 'fixtures', 'sample-script.fountain')])) }),
    // the tool's own source, cut up by its Python chunker
    'rag-codebase-search': () => ({ chunks: JSON.parse(python('rag-codebase-search', ['-c', `import sys, json, pathlib
from rag_code.chunkers.python import chunk_python
r = pathlib.Path(sys.argv[1]); out = []
for f in sorted(r.rglob("*.py")):
    out += [dict(name=c.name, start=c.start_line, end=c.end_line, text=c.text) for c in chunk_python(f, f.relative_to(r).as_posix()) if c.name and c.end_line - c.start_line > 8]
print(json.dumps(out))`, path.join(REPOS, 'rag-codebase-search', 'src')])) }),
    async 'prompt-arena'() {
      fs.mkdirSync(work('prints'), { recursive: true })
      for (const [i, golden] of [false, true].entries()) await once(work('prints', `koi-${i}.png`), async (file) => { const page = await open('film', 'koi', golden); save(file, await frame(page, 0, 0, 1280, 720, 128)); await page.close() })
      return { prints: ['/prints/koi-0.png', '/prints/koi-1.png'] }
    },
    async 'wan-i2v-cli'() {
      await filmed()
      const pick = (a, n, step) => Array.from({ length: n }, (_, i) => `/film/${String(a + i * step).padStart(4, '0')}.png`)
      return { books: [pick(0, 17, 3), pick(52, 17, 2), pick(86, 17, 3)] }
    },
    async 'comfy-workflow-builder'() {
      await filmed()
      const nodes = JSON.parse(python('comfy-workflow-builder', ['-c', `import json
from comfy_wb import WF
wf = WF().load_image("hero.jpg").wan_i2v(prompt="a cinematic dolly-in, golden hour", motion=0.6, frames=49).save_video("out.mp4").build()
print(json.dumps({k: dict(type=v["class_type"], links=[[a, x[0]] for a, x in v["inputs"].items() if isinstance(x, list)]) for k, v in wf.items()}))`]))
      return { nodes, input: '/film/0052.png', output: '/film/0080.png' }
    },
    async 'scene-cut-detector'() {
      const json = await once(work('cuts', 'film.cuts.json'), async () => {
        fs.mkdirSync(work('cuts'), { recursive: true })
        // The film is silent and its shots are flat colours, hence the lower threshold
        python('scene-cut-detector', ['-c', 'import sys, json; from scene_cut_detector import detect_cuts; m = detect_cuts(sys.argv[1], use_audio=False, threshold=0.2); json.dump([dict(frame_index=c.frame_index, confidence=c.confidence) for c in m.cuts], open(sys.argv[2], "w"))', await filmed(), work('cuts', 'film.cuts.json')])
      })
      const cuts = JSON.parse(fs.readFileSync(json, 'utf8'))
      return { cuts, frames: fs.readdirSync(work('film-s')).map((f) => `/film-s/${f}`) }
    },
    async 'ffmpeg-edit-server'() {
      const T = (f) => f / FILM_FPS, dir = work('edit'), [cutA, cutB] = [FILM.sea, FILM.sea + FILM.dunes]
      const out = await once(path.join(dir, 'result.mp4'), async (file) => {
        for (const d of ['up', 'out', 'posters']) fs.mkdirSync(path.join(dir, d), { recursive: true })
        // a tone that comes and goes for the voice, a low one that never stops for the music
        const talk = '0.6*sin(2*PI*1500*t)*(0.65+0.35*sin(2*PI*3.1*t))*(between(t,0.4,1.75)+between(t,4.3,6.5))'
        ffmpeg(['-i', await filmed(), '-f', 'lavfi', '-i', `aevalsrc='${talk}':s=48000:d=8`, '-c:v', 'copy', '-c:a', 'aac', '-shortest', path.join(dir, 'up', 'film.mp4')])
        ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='0.5*sin(2*PI*110*t)*(0.8+0.2*sin(2*PI*2*t))':s=48000:d=8", path.join(dir, 'up', 'music.wav')])
        Object.assign(process.env, { UPLOAD_DIR: path.join(dir, 'up'), OUTPUT_DIR: path.join(dir, 'out'), POSTER_DIR: path.join(dir, 'posters'), FFMPEG_BIN: FFMPEG, FFPROBE_BIN: FFPROBE })
        const server = (await nodeBundle('ffmpeg-edit-server', 'src/server.ts')).buildApp().listen(0)
        const spec = { segments: [{ file: 'film.mp4', mode: 'remove', start: T(cutA), end: T(cutB) }], music: { file: 'music.wav', volume: 0.6, duck: 0.9 }, encoder: { crf: 14, fps: FILM_FPS } }
        const res = await fetch(`http://localhost:${server.address().port}/process`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(spec) })
        const json = await res.json(); server.close()
        if (!json.ok) throw new Error(JSON.stringify(json))
        fs.copyFileSync(path.join(dir, 'out', json.file), file)
      })
      // loudness of the two tones in the finished file
      const level = (filter, n = 38) => {
        const raw = execFileSync(FFMPEG, ['-loglevel', 'error', '-i', out, '-vn', '-af', filter, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 })
        const a = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), k = Math.floor(a.length / n)
        const v = Array.from({ length: n }, (_, i) => Math.sqrt(a.subarray(i * k, i * k + k).reduce((x, y) => x + y * y, 0) / k))
        const top = Math.max(...v); return v.map((x) => x / top)
      }
      fs.mkdirSync(path.join(dir, 'f'), { recursive: true })
      ffmpeg(['-i', out, '-vf', 'scale=640:360', '-q:v', '2', path.join(dir, 'f', '%04d.jpg')])
      const f = (i) => `/edit/f/${String(i + 1).padStart(4, '0')}.jpg`, F = (i) => `/film/${String(i).padStart(4, '0')}.png`
      return { parts: [[f(8), f(28), f(48)], [F(cutA + 4), F(cutA + 28)], [f(cutA + 6), f(cutA + 34), f(cutA + 70)]], voice: level('highpass=f=700:p=2'), music: level('lowpass=f=250:p=2') }
    },
    async 'video-poster-frames'() {
      const { extract } = await nodeBundle('video-poster-frames', 'src/index.ts')
      const o = { input: await filmed(), ffmpegPath: FFMPEG, ffprobePath: FFPROBE, format: 'jpg' }
      fs.mkdirSync(work('poster'), { recursive: true })
      const [cols, rows, padding] = [4, 3, 14]
      await extract({ ...o, strategy: 'grid', output: work('poster', 'sheet.jpg'), cols, rows, tileWidth: 480, padding, background: '#16161d', quality: 95 })
      await extract({ ...o, strategy: 'thumbnail', output: work('poster', 'poster.jpg'), width: 1280, sampleSize: 192, quality: 95 })
      // which cell of the sheet is that?
      const small = (file, crop) => execFileSync(FFMPEG, ['-loglevel', 'error', '-i', file, '-vf', `${crop}scale=32:18`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'])
      const p = small(work('poster', 'poster.jpg'), '')
      const far = Array.from({ length: cols * rows }, (_, i) => small(work('poster', 'sheet.jpg'), `crop=iw/${cols}:ih/${rows}:iw/${cols}*${i % cols}:ih/${rows}*${Math.floor(i / cols)},`).reduce((x, v, k) => x + (v - p[k]) ** 2, 0))
      return { sheet: '/poster/sheet.jpg', poster: '/poster/poster.jpg', tile: far.indexOf(Math.min(...far)) }
    },
    async 'vfx-grain-lavfi'() {
      await filmed(); fs.mkdirSync(work('grain'), { recursive: true })
      const clean = `film/${String(FILM.sea + 18).padStart(4, '0')}.png`
      ffmpeg(['-loop', '1', '-framerate', '24', '-i', work(clean), '-vf', 'scale=854:480', '-frames:v', '6', '-c:v', 'libx264', '-crf', '8', '-pix_fmt', 'yuv420p', work('grain', 'in.mp4')])
      const sh = (name, a, b, ...args) => run('bash', [path.join(REPOS, 'vfx-grain-lavfi', 'scripts', name).replaceAll('\\', '/'), a, b, ...args], { cwd: work('grain'), stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, PATH: path.dirname(FFMPEG) + path.delimiter + process.env.PATH } })
      sh('grain-super16.sh', 'in.mp4', 'out.mp4', '40')
      ffmpeg(['-i', work('grain', 'out.mp4'), work('grain', '%d.png')])
      return { clean: `/${clean}`, graded: [1, 2, 3, 4, 5, 6].map((i) => `/grain/${i}.png`) }
    },
    async 'kinetic-text-ffmpeg'() {
      const n = 80, dir = work('kinetic')
      await once(path.join(dir, 'sea.mp4'), async (file) => {
        fs.mkdirSync(path.join(dir, 'in'), { recursive: true })
        const page = await open('film', 'sea')
        // out and back, so the picture on the screen has no cut either
        for (let k = 0; k < n; k++) save(path.join(dir, 'in', `${String(k).padStart(4, '0')}.png`), await frame(page, 0.5 - 0.4 * Math.cos((TAU * k) / n), 0.5 / n, 960, 540, 32))
        await page.close()
        ffmpeg(['-framerate', String(FPS), '-i', path.join(dir, 'in', '%04d.png'), '-c:v', 'libx264', '-crf', '12', '-pix_fmt', 'yuv420p', file])
      })
      const { render } = await nodeBundle('kinetic-text-ffmpeg', 'src/index.ts')
      const word = (text, t, x, y, color) => ({ text, t, until: 3.8, x, y, color, from: { y: '-25%', opacity: 0 }, ease: 'out-back', animateUntil: t + 0.45, size: 168, stroke: 0, shadow: true, shadowX: 6, shadowY: 6, shadowColor: 'black@0.35' })
      const spec = { width: 960, height: 540, fps: FPS, overlays: [word('WORDS', 0.3, '50%', '34%', '#ffffff'), word('ON', 0.75, '30%', '68%', '#ffffff'), word('CUE', 1.1, '66%', '68%', '#ffd166')] }
      const r = await render(spec, { ffmpegPath: FFMPEG, fontPath: FONT, input: path.join(dir, 'sea.mp4'), output: path.join(dir, 'out.mp4'), inputArgs: ['-loglevel', 'error'], outputArgs: ['-crf', '12'] })
      if (r.code) throw new Error(`kinetic-text exit ${r.code}`)
      fs.mkdirSync(path.join(dir, 'f'), { recursive: true })
      ffmpeg(['-i', path.join(dir, 'out.mp4'), '-q:v', '2', path.join(dir, 'f', '%04d.jpg')])
      return { frames: Array.from({ length: n }, (_, i) => `/kinetic/f/${String(i + 1).padStart(4, '0')}.jpg`), start: 60 }
    },
    async 'webcodecs-mp4-stitcher'() {
      const file = await filmed(), dir = work('stitch'), b0 = FILM.sea + FILM.dunes
      fs.rmSync(path.join(dir, 'f'), { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'f'), { recursive: true })
      // eight frames each: with more than 16 waiting for the encoder the library mixes up their order and loses some
      const N = 8
      for (const [name, a, step] of [['a', 0, 6], ['b', b0, 7]]) ffmpeg(['-i', file, '-vf', `trim=start_frame=${a},select=not(mod(n\\,${step})),setpts=N/24/TB`, '-frames:v', String(N), '-c:v', 'libx264', '-crf', '14', '-bf', '0', path.join(dir, `${name}.mp4`)])
      const page = await ctx.newPage()
      await page.goto('https://studio/')
      await page.addScriptTag({ content: await webBundle('webcodecs-mp4-stitcher', "import { stitch } from './src/index.ts'; import * as M from 'mp4box'; window.stitch = stitch; window.MP4Box = M.default ?? M") })
      const url = await page.evaluate(async () => {
        const clips = await Promise.all(['a', 'b'].map((n) => fetch(`/stitch/${n}.mp4`).then((r) => r.blob())))
        const out = await window.stitch(clips, { width: 848, height: 480, fps: 24, bitrate: 12e6 })
        return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(out) })
      })
      await page.close()
      save(path.join(dir, 'joined.mp4'), url)
      ffmpeg(['-i', path.join(dir, 'joined.mp4'), '-fps_mode', 'passthrough', '-vf', 'crop=848:476,scale=854:480:flags=lanczos', '-q:v', '2', path.join(dir, 'f', '%04d.jpg')])
      const all = fs.readdirSync(path.join(dir, 'f')).sort().map((x) => `/stitch/f/${x}`)
      if (all.length !== 2 * N) throw new Error(`${all.length} frames instead of ${2 * N}`)
      return { left: [all[2], all[7]], right: [all[12], all[15]] }
    },
    'rife-frame-bridge': () => ({ between: JSON.parse(python('rife-frame-bridge', ['-c', 'import sys, runpy, json; print(json.dumps(runpy.run_path(sys.argv[1])["timestamps_for_factor"](4)))', path.join(REPOS, 'rife-frame-bridge', 'src', 'rife_bridge', 'pipeline', 'factor.py')])) }),
    // the cache fetches our cloud once and hands it out in byte ranges
    async 'gaussian-splat-cache'() {
      fs.mkdirSync(work('cache'), { recursive: true })
      const page = await open('film', 'dunes')
      const file = splatFile(await page.evaluate(() => window.studio.toadstool()))
      await page.close()
      let fetched = 0
      const http = await import('node:http')
      const upstream = http.createServer((_, res) => { fetched++; res.setHeader('Content-Length', file.length); res.end(file) }).listen(0)
      const { createSplatCache, express } = await nodeBundle('gaussian-splat-cache', "export * from './src/index.ts'; export { default as express } from 'express'")
      const { router } = createSplatCache({ cacheDir: work('cache'), ttlMs: 1, samples: { toadstool: { path: 'toadstool.splat' } }, upstream: { kind: 'http', baseUrl: `http://localhost:${upstream.address().port}` } })
      const server = express().use(router).listen(0)
      const chunks = [], part = 1 << 16
      for (let a = 0; a < file.length; a += part) {
        const res = await fetch(`http://localhost:${server.address().port}/toadstool`, { headers: { Range: `bytes=${a}-${a + part - 1}` } })
        const [, start, end] = res.headers.get('content-range').match(/bytes (\d+)-(\d+)/).map(Number)
        if (file.compare(Buffer.from(await res.arrayBuffer()), 0, undefined, start, end + 1)) throw new Error('wrong bytes')
        chunks.push({ start, end })
      }
      server.close(); upstream.close()
      if (fetched > 1) throw new Error(`fetched ${fetched} times`)
      return { chunks }
    },
    async 'scroll-cinematic-hero'() {
      await filmed(); fs.mkdirSync(work('hero'), { recursive: true })
      ffmpeg(['-start_number', String(FILM.sea), '-i', work('film', '%04d.png'), '-frames:v', String(FILM.dunes), '-c:v', 'libwebp', '-quality', '92', work('hero', 'frame_%04d.webp')])
      const page = await ctx.newPage()
      await page.setViewportSize({ width: 1280, height: 720 })
      await page.goto('https://studio/')
      await page.addScriptTag({ content: await webBundle('scroll-cinematic-hero', `
        import * as React from 'react'; import { createRoot } from 'react-dom/client'; import { ScrollCinematicHero } from './src/index.ts'
        document.head.insertAdjacentHTML('beforeend', '<style>body{margin:0}::-webkit-scrollbar{display:none}h1{position:absolute;left:0;right:0;bottom:70px;margin:0;text-align:center;color:#fff;font:400 104px/1 "Instrument Serif",Georgia,serif;text-shadow:0 4px 30px #0006}</style>')
        document.body.append(document.createElement('div'))
        createRoot(document.body.lastChild).render(<ScrollCinematicHero frameCount={${FILM.dunes}} basePath="/hero" forceTier="full" showScrubber={false} onReady={() => { window.ready = true }}><h1>The film begins when you scroll.</h1></ScrollCinematicHero>)`) })
      await page.waitForFunction('window.ready'); await page.evaluate(() => document.fonts.load('104px "Instrument Serif"')); await page.waitForTimeout(800)
      const n = 34, screens = []
      for (let i = 0; i < n; i++) {
        await page.evaluate((k) => scrollTo(0, k * (document.documentElement.scrollHeight - innerHeight)), i / (n - 1))
        await page.waitForTimeout(90)
        await page.screenshot({ path: work('hero', `s${i}.jpg`), type: 'jpeg', quality: 93 }); screens.push(`/hero/s${i}.jpg`)
      }
      await page.close()
      return { screens }
    },
    async 'gsap-chapter-reel'() {
      fs.mkdirSync(work('reel'), { recursive: true })
      const c = await browser.newContext({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 })
      await c.route('https://studio/**', serve)
      const page = await c.newPage()
      await page.goto('https://studio/')
      await page.addScriptTag({ content: await webBundle('gsap-chapter-reel', `
        import * as React from 'react'; import { createRoot } from 'react-dom/client'; import { ChapterReel, Chapter } from './src/index.ts'
        document.head.insertAdjacentHTML('beforeend', '<style>body{margin:0;font-family:Geist,sans-serif}::-webkit-scrollbar{display:none}.chapter-title{font-size:66px!important;letter-spacing:-.03em;text-wrap:balance}.chapter-n{font-size:34px!important;letter-spacing:.2em!important}.chapter-content{width:500px}</style>')
        document.body.append(document.createElement('div'))
        createRoot(document.body.lastChild).render(<ChapterReel>
          <Chapter index={1} title="Open With A Bang" />
          <Chapter index={2} title="Build Tension" accent="linear-gradient(135deg, #06b6d4, #6366f1)" />
          <Chapter index={3} title="Cinematic Close" accent="linear-gradient(135deg, #f43f5e, #a855f7)" />
        </ChapterReel>)`) })
      await page.waitForTimeout(700)
      const chapters = []
      for (let i = 0; i < 3; i++) {
        // a chapter is pinned for one screen, then the next one comes up
        await page.evaluate((k) => scrollTo(0, innerHeight * (2 * k + 0.5)), i)
        await page.waitForTimeout(1900)
        await page.screenshot({ path: work('reel', `${i}.png`) }); chapters.push(`/reel/${i}.png`)
      }
      await c.close()
      return { chapters }
    },
    async 'splat-trimmer'() {
      const page = await open('film', 'dunes')
      const list = await page.evaluate(() => window.studio.plant())
      await page.close()
      const buf = splatFile(list)
      fs.writeFileSync(work('plant.splat'), buf)
      // Only the .splat reader and writer run, so a missing plyfile is no problem
      const cli = 'import sys, types\ntry: import plyfile\nexcept ImportError: m = sys.modules["plyfile"] = types.ModuleType("plyfile"); m.PlyData = m.PlyElement = object\nfrom splat_trimmer.cli import app; app()'
      const log = python('splat-trimmer', ['-c', cli, 'trim', work('plant.splat'), '--output', work('plant.trimmed.splat'), '--percentile', '98.6'])
      const nums = log.replace(/\s+/g, ' ').match(/Auto AABB[^[]*\[([^\]]+)\] -> \[([^\]]+)\]/)
      const left = fs.readFileSync(work('plant.trimmed.splat'))
      const kept = []
      for (let i = 0, k = 0; i < list.length && k * 32 < left.length; i++) if (buf.compare(left, k * 32, k * 32 + 12, i * 32, i * 32 + 12) === 0) { kept.push(i); k++ }
      if (kept.length * 32 !== left.length) throw new Error('trimmed splats do not match')
      return { kept, box: [nums[1], nums[2]].map((x) => x.split(',').map(Number)) }
    },
  }

  const want = process.argv.slice(2)
  const ids = Object.keys(CARDS).filter((id) => !want.length || want.includes(id))
  let failed = 0, sum = 0
  for (const id of ids) {
    const { secs, crf = 34 } = CARDS[id], SHUTTER = 0.45 // of a frame
    const name = path.join(OUT, id)
    try {
      const page = await open('card', id, await TOOLS[id]?.())
      const n = Math.round(secs * FPS)
      const master = path.join(process.env.MASTERS || WORK, `${id}.png`)
      save(master, await frame(page, 0, SHUTTER / n, 1600, 900, 256))
      for (const w of [400, 800]) ffmpeg(['-i', master, '-vf', `scale=${w}:${(w * 9) / 16}:flags=lanczos`, '-c:v', 'libwebp', '-preset', 'picture', '-compression_level', '6', '-quality', '84', `${name}-${w}.webp`])
      let line = `${id}  ${kb(`${name}-400.webp`)} + ${kb(`${name}-800.webp`)} KB`
      if (!process.env.STILLS) {
        const dir = work('clip', id)
        fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true })
        for (let i = 0; i < n; i++) save(path.join(dir, `${String(i).padStart(4, '0')}.png`), await frame(page, i / n, SHUTTER / n, 640, 360, 64))
        ffmpeg(['-framerate', String(FPS), '-i', path.join(dir, '%04d.png'), '-an', '-pix_fmt', 'yuv420p', '-c:v', 'libvpx-vp9', '-crf', String(crf), '-b:v', '0', '-g', '200', '-row-mt', '1', '-cpu-used', '1', `${name}.webm`])
        line += `, clip ${kb(`${name}.webm`)} KB`
      }
      await page.close()
      console.log(line)
    } catch (e) { failed++; console.log(`${id}  FAILED ${e.stack.split('\n').slice(0, 3).join(' | ')}`) }
    for (const f of [`${name}-400.webp`, `${name}-800.webp`, `${name}.webm`]) if (fs.existsSync(f)) sum += fs.statSync(f).size
  }
  await browser.close()
  if (!process.env.WORK) fs.rmSync(WORK, { recursive: true, force: true })
  console.log(`${ids.length - failed} of ${ids.length} cards, ${Math.round(sum / 1024)} KB`)
  process.exit(failed ? 1 : 0)
}
if (typeof window === 'undefined') main()

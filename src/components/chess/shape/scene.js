// "The shape of a game" — the drawing.
//
// Time is the vertical axis. Every piece pulls a thread up from its start
// square: straight while it waits, bending where it moved, ending in a spark
// where it was taken. The board of the current moment rides on top.
//
// All threads are ONE mesh. Because height is time, "play" is a single
// uniform: the shader drops everything above `now`. Nothing is drawn unless
// something changed, so an open but untouched shape costs no frames.
import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, LineBasicMaterial,
  LineSegments, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Sprite,
  SpriteMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three'
import { followPieces, uciSquares } from '../../../lib/chessTrack'

const TILT = 1.12            // resting camera angle from straight above
const HALF = Math.tan((13 * Math.PI) / 180)
const RADIUS = { pawn: 0.05, knight: 0.068, bishop: 0.068, rook: 0.075, queen: 0.095, king: 0.105 }
const TONE = {
  white: { pawn: '#e9d3a4', knight: '#f7e3b5', bishop: '#f7e3b5', rook: '#ffd98a', queen: '#ffb52e', king: '#fff4d6' },
  black: { pawn: '#6f63d8', knight: '#8b7cf6', bishop: '#8b7cf6', rook: '#a78bfa', queen: '#e14bf0', king: '#ff4d7d' },
}
const LETTER = { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: 'P' }

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (t) => t * t * (3 - 2 * t)
const lerp = (a, b, t) => a + (b - a) * t
const spot = (key) => [key.charCodeAt(0) - 97 - 3.5, 3.5 - (key.charCodeAt(1) - 49)]

// ── Threads ──────────────────────────────────────────────────────────
// Points of one piece's life. `idle` is 1 until it first moves: pieces that
// never took part stay faint, so the eye follows the ones that did.
function lifeline(piece, step, plies) {
  const pts = []
  const push = (x, y, z, idle) => {
    const last = pts.at(-1)
    if (last && y - last.y < 1e-4) return
    pts.push({ x, y, z, idle })
  }
  let [x, z] = spot(piece.stops[0].key)
  const born = piece.stops[0].ply
  push(x, born * step, z, piece.stops.length > 1 || born ? 0.75 : 1)
  piece.stops.slice(1).forEach((stop, i) => {
    const [nx, nz] = spot(stop.key)
    const t0 = (stop.ply - 1) * step
    push(x, t0, z, i ? 0 : 0.75)
    for (let k = 1; k <= 10; k++) {
      const e = smooth(k / 10)
      push(lerp(x, nx, e), t0 + (k / 10) * step, lerp(z, nz, e), 0)
    }
    x = nx; z = nz
  })
  const moved = piece.stops.length > 1 || born > 0
  push(x, (piece.died ?? plies) * step + 1e-3, z, moved ? 0 : 1)
  return pts
}

const SIDES = 7
function addTube(out, pts, radius, color) {
  if (pts.length < 2) return
  const base = out.position.length / 3
  const n = new Vector3(1, 0, 0)
  const t = new Vector3()
  const b = new Vector3()
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)]
    const c = pts[Math.min(pts.length - 1, i + 1)]
    t.set(c.x - a.x, c.y - a.y, c.z - a.z).normalize()
    // Carry the ring along without twisting it.
    n.addScaledVector(t, -n.dot(t))
    if (n.lengthSq() < 1e-6) n.set(0, 0, 1).addScaledVector(t, -t.z)
    n.normalize()
    b.crossVectors(t, n)
    for (let s = 0; s < SIDES; s++) {
      const w = (s / SIDES) * Math.PI * 2
      const [cw, sw] = [Math.cos(w), Math.sin(w)]
      const nx = n.x * cw + b.x * sw
      const ny = n.y * cw + b.y * sw
      const nz = n.z * cw + b.z * sw
      out.position.push(p.x + nx * radius, p.y + ny * radius, p.z + nz * radius)
      out.normal.push(nx, ny, nz)
      out.color.push(color.r, color.g, color.b)
      out.idle.push(p.idle)
      if (i) {
        const u = base + (i - 1) * SIDES
        const v = base + i * SIDES
        const m = (s + 1) % SIDES
        out.index.push(u + s, v + s, u + m, u + m, v + s, v + m)
      }
    }
  })
}

const THREAD_VERT = `
  attribute vec3 tint; attribute float idle;
  uniform float swell;
  varying vec3 vN, vV, vTint; varying float vY, vIdle;
  void main() {
    vec4 p = modelViewMatrix * vec4(position + normal * swell, 1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz);
    vTint = tint; vIdle = idle; vY = position.y;
    gl_Position = projectionMatrix * p;
  }`
const THREAD_FRAG = `
  uniform float now;
  varying vec3 vN, vV, vTint; varying float vY, vIdle;
  void main() {
    if (vY > now) discard;
    vec3 n = normalize(vN);
    float lit = 0.5 + 0.5 * max(dot(n, normalize(vec3(0.35, 0.8, 0.5))), 0.0);
    float rim = pow(1.0 - abs(dot(n, vV)), 2.0);
    float age = mix(0.6, 1.0, clamp(vY / max(now, 0.01), 0.0, 1.0));
    float head = smoothstep(now - 1.1, now, vY);
    vec3 c = vTint * (lit * age + rim * 0.45);
    c = mix(c, vTint * 0.17 + vec3(0.02, 0.02, 0.035), vIdle);
    c += vTint * head * head * mix(0.75, 0.2, vIdle);
    gl_FragColor = vec4(c, 1.0);
  }`
const HALO_FRAG = `
  uniform float now;
  varying vec3 vN, vV, vTint; varying float vY, vIdle;
  void main() {
    if (vY > now) discard;
    float core = max(dot(normalize(vN), vV), 0.0);
    float head = smoothstep(now - 1.1, now, vY);
    gl_FragColor = vec4(vTint, core * core * (0.13 + head * 0.2) * (1.0 - vIdle));
  }`
const SPARK_VERT = `
  attribute vec3 tint; attribute float size;
  uniform float now, scale;
  varying vec3 vTint; varying float vFlare;
  void main() {
    vec4 p = modelViewMatrix * vec4(position, 1.0);
    float since = now - position.y;
    vFlare = since < 0.0 ? 0.0 : 1.0 + 2.2 * exp(-since * 5.0);
    vTint = tint;
    gl_PointSize = since < 0.0 ? 0.0 : size * scale * (0.8 + 0.35 * vFlare) / -p.z;
    gl_Position = projectionMatrix * p;
  }`
const SPARK_FRAG = `
  varying vec3 vTint; varying float vFlare;
  void main() {
    if (vFlare <= 0.0) discard;
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    float r = length(q);
    float star = max(0.0, 1.0 - r) * (0.35 + 0.65 * smoothstep(0.16, 0.0, abs(q.x * q.y) * 6.0));
    float core = smoothstep(0.34, 0.0, r);
    gl_FragColor = vec4(mix(vTint, vec3(1.0), core), min(1.0, (star + core) * min(vFlare, 1.8)));
  }`

// ── Pictures ─────────────────────────────────────────────────────────
function boardTexture(look, dim) {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    g.fillStyle = (r + f) % 2 ? look.dark : look.light
    g.fillRect(f * 64, r * 64, 64, 64)
  }
  if (dim) { g.fillStyle = `rgba(9, 8, 14, ${dim})`; g.fillRect(0, 0, 512, 512) }
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

// The piece SVGs carry no size of their own, which some browsers refuse to
// draw on a canvas, so one is written in before they are loaded.
async function pieceTexture(set, name) {
  const svg = await (await fetch(`/piece/${set}/${name}.svg`)).text()
  const url = URL.createObjectURL(new Blob([svg.replace('<svg', '<svg width="160" height="160"')], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const c = document.createElement('canvas')
    c.width = c.height = 160
    const g = c.getContext('2d')
    // A pale edge keeps black pieces readable on the dark stage.
    g.shadowColor = name[0] === 'b' ? 'rgba(214, 200, 255, 0.95)' : 'rgba(0, 0, 0, 0.6)'
    g.shadowBlur = 7
    g.drawImage(img, 8, 8, 144, 144)
    const t = new CanvasTexture(c)
    t.colorSpace = SRGBColorSpace
    return t
  } finally { URL.revokeObjectURL(url) }
}

/**
 * positions — from positionsOf()
 * overhead  — start as the flat board seen from above (then call open())
 * onFrame   — ({ ply, x, y }) after each drawn frame: the move on show and
 *             where the edge of its board is on screen, for the label
 */
export function createShape({ canvas, positions, pieceSet, look, white = true, fine = true, still = false, overhead = false, fromStart = false, onFrame, onEnd }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, fine ? 2 : 1.25))
  const scene = new Scene()
  const camera = new PerspectiveCamera(26, 1, 1, 120)

  const plies = Math.max(1, positions.length - 1)
  const height = clamp(plies * 0.2, 3, 9.5)
  const step = height / plies
  const pieces = followPieces(positions)
  const trash = []
  const keep = (x) => { trash.push(x); return x }

  // Threads and their halo share one geometry and one clock.
  // Opened over a board, the first picture is the position on that board: the
  // last one of a finished game, or the start position.
  const home = overhead && fromStart ? 0 : height
  const now = { value: home }
  const buf = { position: [], normal: [], color: [], idle: [], index: [] }
  const tint = new Color()
  for (const p of pieces) {
    tint.set(TONE[p.color][p.role]).convertLinearToSRGB()
    addTube(buf, lifeline(p, step, plies), RADIUS[p.role], tint)
  }
  const geo = keep(new BufferGeometry())
  geo.setAttribute('position', new Float32BufferAttribute(buf.position, 3))
  geo.setAttribute('normal', new Float32BufferAttribute(buf.normal, 3))
  geo.setAttribute('tint', new Float32BufferAttribute(buf.color, 3))
  geo.setAttribute('idle', new Float32BufferAttribute(buf.idle, 1))
  geo.setIndex(buf.index)
  scene.add(new Mesh(geo, keep(new ShaderMaterial({ vertexShader: THREAD_VERT, fragmentShader: THREAD_FRAG, uniforms: { now, swell: { value: 0 } } }))))
  if (fine) {
    const halo = new Mesh(geo, keep(new ShaderMaterial({
      vertexShader: THREAD_VERT, fragmentShader: HALO_FRAG, uniforms: { now, swell: { value: 0.14 } },
      transparent: true, depthWrite: false, blending: AdditiveBlending,
    })))
    halo.renderOrder = 1
    scene.add(halo)
  }

  // Sparks: where something was taken, and (small, rose) where a king was hit.
  const sp = { position: [], tint: [], size: [] }
  const spark = (key, ply, color, size) => {
    const [x, z] = spot(key)
    sp.position.push(x, ply * step, z)
    tint.set(color).convertLinearToSRGB()
    sp.tint.push(tint.r, tint.g, tint.b)
    sp.size.push(size)
  }
  for (const p of pieces) if (p.died != null) spark(p.stops.at(-1).key, p.died, TONE[p.color][p.role], p.role === 'pawn' ? 0.8 : p.role === 'queen' ? 1.7 : 1.15)
  positions.forEach((pos, ply) => {
    if (!pos.check) return
    const color = ply % 2 === (positions[0].fen.split(' ')[1] === 'b' ? 0 : 1) ? 'black' : 'white'
    const king = pieces.find(p => p.role === 'king' && p.color === color)
    const at = king?.stops.findLast(s => s.ply <= ply)
    if (at) spark(at.key, ply, '#ff4d7d', ply === plies ? 2.2 : 0.7)
  })
  const scale = { value: 1 }
  const spGeo = keep(new BufferGeometry())
  spGeo.setAttribute('position', new Float32BufferAttribute(sp.position, 3))
  spGeo.setAttribute('tint', new Float32BufferAttribute(sp.tint, 3))
  spGeo.setAttribute('size', new Float32BufferAttribute(sp.size, 1))
  const sparks = new Points(spGeo, keep(new ShaderMaterial({
    vertexShader: SPARK_VERT, fragmentShader: SPARK_FRAG, uniforms: { now, scale },
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  })))
  sparks.renderOrder = 2
  sparks.frustumCulled = false
  scene.add(sparks)

  // The first board at the bottom, the current one riding on top.
  const square = keep(new PlaneGeometry(8, 8))
  const flat = (map, opacity) => {
    const m = new Mesh(square, keep(new MeshBasicMaterial({ map: keep(map), transparent: true, opacity, side: DoubleSide, depthWrite: false })))
    m.rotation.x = -Math.PI / 2
    scene.add(m)
    return m
  }
  const ground = flat(boardTexture(look, 0.62), 1)
  ground.position.y = -0.02
  ground.renderOrder = -2
  const slice = flat(boardTexture(look, 0), 1)
  slice.renderOrder = 3
  const edge = new LineSegments(
    keep(new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-4, 0, -4, 4, 0, -4, 4, 0, -4, 4, 0, 4, 4, 0, 4, -4, 0, 4, -4, 0, 4, -4, 0, -4], 3))),
    keep(new LineBasicMaterial({ color: '#ffe2a6', transparent: true, opacity: 0.8 })))
  edge.renderOrder = 4
  scene.add(edge)
  // The squares of the last move, lit on the riding board.
  const marks = [0, 1].map(() => {
    const m = new Mesh(square, keep(new MeshBasicMaterial({ color: '#f6b23c', transparent: true, opacity: 0.5, depthWrite: false, side: DoubleSide })))
    m.rotation.x = -Math.PI / 2
    m.scale.set(1 / 8, 1 / 8, 1)
    m.renderOrder = 4
    scene.add(m)
    return m
  })

  const maps = new Map()
  const figures = pieces.map(p => {
    const s = new Sprite(keep(new SpriteMaterial({ transparent: true, depthTest: false, opacity: 0 })))
    s.renderOrder = 5
    s.visible = false
    scene.add(s)
    return { p, s }
  })
  let dead = false
  Promise.all(['w', 'b'].flatMap(c => Object.values(LETTER).map(async l => {
    const t = await pieceTexture(pieceSet, c + l).catch(() => null)
    if (t) { if (dead) t.dispose(); else maps.set(c + l, keep(t)) }
  }))).then(() => { if (!dead) { ready = true; draw() } })
  let ready = false

  // ── State ──
  const view = { tilt: overhead ? 0 : 1, turn: white ? 0 : Math.PI, spin: overhead ? 0 : -0.62, lean: 0 }
  let mode = null            // running animation: { from, to, t0, ms, run, end }
  let raf = 0
  let speed = 0

  function place() {
    const t = now.value / step
    const ply = clamp(Math.floor(t + 1e-4), 0, plies)
    const k = smooth(view.tilt)
    slice.position.y = edge.position.y = now.value + 0.01
    slice.material.opacity = lerp(1, 0.42, k)
    edge.material.opacity = 0.8 * k
    const last = uciSquares(positions[ply].uci) || []
    marks.forEach((m, i) => {
      m.visible = !!last[i]
      if (last[i]) { const [x, z] = spot(last[i]); m.position.set(x, now.value + 0.02, z) }
    })
    for (const { p, s } of figures) {
      const gone = (p.died != null && t >= p.died - 1e-4) || t < p.stops[0].ply - 1e-4
      s.visible = ready && !gone
      if (!s.visible) continue
      const i = p.stops.findLastIndex(q => q.ply <= t + 1e-4)
      let [x, z] = spot(p.stops[i].key)
      const next = p.stops[i + 1]
      if (next && next.ply - 1 < t) {
        const e = smooth(clamp(t - (next.ply - 1), 0, 1))
        const [nx, nz] = spot(next.key)
        x = lerp(x, nx, e); z = lerp(z, nz, e)
      }
      const role = p.promoted.findLast(q => q.ply <= t + 1e-4)?.role ?? p.role
      const map = maps.get(p.color[0] + LETTER[role])
      if (s.material.map !== map) { s.material.map = map; s.material.needsUpdate = true }
      s.material.opacity = 1
      s.center.set(0.5, lerp(0.5, 0.14, k))
      s.position.set(x, now.value + 0.03, z)
    }

    // From straight above, filling the canvas like the board it came from, to
    // the resting angle with the whole shape in view.
    const aspect = camera.aspect
    const phi = clamp(lerp(0.001, TILT + view.lean, k), 0.001, 1.5)
    const theta = view.turn + view.spin * k
    const need = Math.max((height * Math.sin(TILT) + 6.4) / 2, 5.95 / aspect)
    const dist = lerp(4 / HALF / Math.min(1, aspect), need / HALF + 1.2, k)
    const ty = lerp(now.value, height * 0.47 - 0.55, k)
    camera.position.set(Math.sin(phi) * Math.sin(theta) * dist, ty + Math.cos(phi) * dist, Math.sin(phi) * Math.cos(theta) * dist)
    // Straight down has no "up" of its own; give it the far side of the board.
    camera.up.set(-Math.sin(theta), phi < 0.05 ? 0.02 : 1, -Math.cos(theta)).normalize()
    if (phi >= 0.05) camera.up.set(0, 1, 0)
    camera.lookAt(0, ty, 0)
    return ply
  }

  const corner = new Vector3()
  function draw() {
    if (dead) return
    const ply = place()
    renderer.render(scene, camera)
    // The corner of the riding board that is furthest right on screen.
    let best = null
    for (const [x, z] of [[4, 4], [4, -4], [-4, 4], [-4, -4]]) {
      corner.set(x, now.value, z).project(camera)
      if (!best || corner.x > best[0]) best = [corner.x, corner.y]
    }
    onFrame?.({ ply, x: (best[0] + 1) / 2, y: (1 - best[1]) / 2, tilt: view.tilt })
  }

  function tick(t) {
    raf = 0
    if (dead) return
    if (mode) {
      mode.t0 ??= t
      const p = Math.min(1, (t - mode.t0) / mode.ms)
      mode.run(p)
      if (p >= 1) { const done = mode.end; mode = null; done?.() }
    }
    if (speed) {
      view.spin += speed
      speed *= 0.93
      if (Math.abs(speed) < 0.0004) speed = 0
    }
    draw()
    if (mode || speed) wake()
  }
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(tick) }
  const run = (ms, step, end) => {
    if (still) { step(1); mode = null; end?.(); wake(); return }
    mode = { ms, run: step, end }
    wake()
  }

  const api = {
    plies,
    size(w, h) {
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      scale.value = (h * renderer.getPixelRatio()) / (2 * HALF)
      draw()
    },
    /** Tip the board back until the threads below it come into view. */
    open(end) {
      const s0 = view.spin
      if (still) now.value = height
      run(1500, p => { const e = 1 - (1 - p) ** 3; view.tilt = e; view.spin = lerp(s0, -0.62, e) }, end)
    },
    /** Back to the flat board. */
    close(end) {
      const t0 = view.tilt; const s0 = view.spin; const n0 = now.value
      run(520, p => { const e = smooth(p); view.tilt = lerp(t0, 0, e); view.spin = lerp(s0, 0, e); now.value = lerp(n0, home, e) }, end)
    },
    /** Sink to the start, then let the game grow again. */
    play(from = 0) {
      const begin = now.value
      const start = from * step
      const grow = () => {
        const ms = clamp(plies * 105, 3800, 9500) * (1 - start / height)
        const s0 = view.spin
        run(Math.max(300, ms), p => { now.value = lerp(start, height, p); view.spin = s0 + p * 0.85 * (1 - start / height) }, onEnd)
      }
      if (begin - start < 0.01) grow()
      else run(650, p => { now.value = lerp(begin, start, smooth(p)) }, grow)
    },
    pause() { mode = null; now.value = Math.round(now.value / step) * step; wake() },
    seek(ply) { mode = null; now.value = clamp(ply, 0, plies) * step; wake() },
    /** Turn by hand. */
    turn(dx, dy) {
      view.spin -= dx * 0.0075
      view.lean = clamp(view.lean - dy * 0.005, -0.95, 0.36)
      wake()
    },
    fling(vx) { if (!still) { speed = clamp(-vx * 0.0075, -0.09, 0.09); wake() } },
    dispose() {
      dead = true
      cancelAnimationFrame(raf)
      trash.forEach(x => x.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
  return api
}

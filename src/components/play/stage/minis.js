// The games as things that stand on a table: a small model of each, about 60 cm
// wide, on y = 0. Made once from simple shapes and shared by all the tables.
//
//   makeMini('chess', day)       a scene for studio.js with one of them alone
//   const m = mini('chess')      m.root, m.update(now) where something moves, m.release()
import {
  BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, InstancedMesh,
  LatheGeometry, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Path, PerspectiveCamera, Quaternion, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { shine } from './studio'

const { sin, cos, PI, abs, hypot } = Math
const known = new Map()
const once = (key, make) => { if (!known.has(key)) known.set(key, make()); return known.get(key) }
const stuff = (color, roughness = 0.5, more) => once(`${color} ${roughness} ${JSON.stringify(more ?? '')}`, () => new (more?.clearcoat || more?.transmission ? MeshPhysicalMaterial : MeshStandardMaterial)({ color, roughness, ...more }))
const put = (geometry, material, x = 0, y = 0, z = 0) => {
  const m = new Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  return m
}
const at = new Vector3(), turn = new Quaternion(), one = new Vector3(), grid = new Matrix4()
/** Many of the same: spots are [x, y, z, turn, size, colour]. */
const many = (geometry, material, spots) => {
  const m = new InstancedMesh(geometry, material, spots.length), c = new Color()
  spots.forEach(([x, y, z, a = 0, s = 1, color], i) => {
    m.setMatrixAt(i, grid.compose(at.set(x, y, z), turn.setFromAxisAngle(one.set(0, 1, 0), a), one.set(s, s, s)))
    if (color) m.setColorAt(i, c.set(color))
  })
  m.castShadow = m.receiveShadow = true
  return m
}
const rounded = (w, d, r) => {
  const s = new Shape(), x = w / 2, y = d / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}
/** A lying plate with rounded corners and soft edges, its top at h. */
const plate = (w, d, h, r, soft = 0.006, holes) => {
  const s = rounded(w - soft * 2, d - soft * 2, r)
  if (holes) s.holes.push(...holes)
  const g = new ExtrudeGeometry(s, { depth: Math.max(0.0005, h - soft * 2), bevelEnabled: true, bevelSize: soft, bevelThickness: soft, bevelSegments: 3, curveSegments: 10 })
  g.rotateX(-PI / 2)
  g.translate(0, soft, 0)
  return g
}
const turned = (points, n = 28) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), n)
const drawn = (w, h, draw) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new CanvasTexture(c)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}
// The top of a plate takes a picture: texture places from where a corner lies.
const topped = (g, w, d) => {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = 0.5 - p.getZ(i) / d }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  return g
}

const board = (light, dark, n) => drawn(1024, 1024, (g, w) => {
  const s = w / n
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = (i + j) % 2 ? dark : light
    g.fillRect(i * s, j * s, s, s)
    g.globalAlpha = 0.09
    for (let k = 0; k < 14; k++) { g.fillStyle = k % 2 ? '#000' : '#fff'; const y = j * s + ((k * 37 + i * 53 + j * 91) % 128) / 128 * s; g.fillRect(i * s, y, s, 1 + (k % 3)) }
    g.globalAlpha = 1
  }
})

const MINIS = {
  'glass-hockey'() {
    const g = new Group(), w = 0.66, d = 0.4
    const ice = drawn(1024, 620, (c, W, H) => {
      const f = c.createLinearGradient(0, 0, W, H)
      f.addColorStop(0, '#12314a'); f.addColorStop(0.5, '#1c4d6b'); f.addColorStop(1, '#12314a')
      c.fillStyle = f; c.fillRect(0, 0, W, H)
      c.lineWidth = 7
      for (const [x, color] of [[0, '#ffb340'], [W, '#ff5d86']]) { c.strokeStyle = color; c.beginPath(); c.arc(x, H / 2, 150, 0, 7); c.stroke() }
      c.strokeStyle = '#bff3ff'; c.shadowColor = '#7fe6ff'; c.shadowBlur = 24
      c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke()
      c.beginPath(); c.arc(W / 2, H / 2, 92, 0, 7); c.stroke()
    })
    g.add(put(plate(w + 0.05, d + 0.05, 0.05, 0.07, 0.012), stuff('#2b2233', 0.45)))
    g.add(put(topped(plate(w, d, 0.012, 0.055, 0.002), w, d), new MeshPhysicalMaterial({ map: ice, roughness: 0.12, clearcoat: 1, envMap: shine(), emissive: '#ffffff', emissiveMap: ice, emissiveIntensity: 0.35 }), 0, 0.05))
    // walls of glass that glow at the top
    const inner = new Path(rounded(w - 0.002, d - 0.002, 0.055).getPoints(10).reverse())
    g.add(put(plate(w + 0.026, d + 0.026, 0.045, 0.066, 0.004, [inner]), stuff('#bfefff', 0.08, { transparent: true, opacity: 0.32, envMap: shine() }), 0, 0.055))
    const ring = rounded(w + 0.012, d + 0.012, 0.06).getPoints(12).map((p) => new Vector3(p.x, 0.103, p.y))
    g.add(put(new TubeGeometry(new CatmullRomCurve3(ring, true, 'catmullrom', 0.1), 160, 0.0045, 6, true), stuff('#9beeff', 0.3, { emissive: '#4fd8ff', emissiveIntensity: 1.4 })))
    for (const [o, color] of [[-1, '#ffb340'], [1, '#ff5d86']]) g.add(put(new BoxGeometry(0.014, 0.03, 0.15), stuff(color, 0.4, { emissive: color, emissiveIntensity: 0.9 }), o * (w / 2 + 0.008), 0.078))
    const mallet = once('mallet', () => turned([[0, 0], [0.043, 0], [0.047, 0.005], [0.047, 0.016], [0.042, 0.021], [0.022, 0.024], [0.0165, 0.032], [0.0165, 0.05], [0.02, 0.058], [0.018, 0.068], [0.009, 0.073], [0, 0.074]], 36))
    const a = put(mallet, stuff('#ffb340', 0.25, { clearcoat: 1, envMap: shine() }), -0.2, 0.063, 0.03), b = put(mallet, stuff('#ff5d86', 0.25, { clearcoat: 1, envMap: shine() }), 0.21, 0.063, -0.04)
    const puck = put(new CylinderGeometry(0.029, 0.029, 0.013, 32), stuff('#f4fbff', 0.2, { emissive: '#8fe9ff', emissiveIntensity: 0.6 }), 0.02, 0.07, 0.05)
    g.add(a, b, puck)
    // The puck goes round between two bands, the mallets meet it.
    const saw = (x) => abs(((x % 2) + 2) % 2 - 1) * 2 - 1
    return { root: g, update(t) { const x = saw(t * 0.62), z = saw(t * 0.41 + 0.3); puck.position.set(x * 0.225, 0.07, z * 0.14); a.position.set(-0.25 + 0.03 * Math.max(0, -x), 0.063, z * 0.13); b.position.set(0.25 - 0.03 * Math.max(0, x), 0.063, z * 0.13) } }
  },

  'thin-floor'() {
    const g = new Group(), s = 0.046, tile = once('tile', () => new CylinderGeometry(s * 0.94, s * 0.9, 0.016, 6)), layers = []
    g.add(put(turned([[0, 0], [0.27, 0], [0.285, 0.008], [0.285, 0.02], [0.27, 0.028], [0, 0.028]], 48), stuff('#232038', 0.5)))
    const gone = (l, x, z) => { const v = sin(x * 12.99 + z * 78.2 + l * 37.7) * 43758.5; return v - Math.floor(v) < [0.52, 0.22, 0.34][l] }
    const tones = [['#6c5ce0', '#8878f0'], ['#22b8a6', '#4fd8c4'], ['#ffb84d', '#ffd07a']]
    for (let l = 0; l < 3; l++) for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) {
      const x = s * 1.5 * q, z = s * Math.sqrt(3) * (r + q / 2)
      if (hypot(x, z) > 0.262) continue
      if (!gone(l, x, z)) layers.push([x, 0.075 + l * 0.098, z, 0, 1, tones[l][(q + r * 2 + 30) % 2]])
    }
    g.add(many(tile, stuff('#ffffff', 0.32, { clearcoat: 0.6, envMap: shine() }), layers))
    // three that are falling
    const falling = [0, 1, 2].map((i) => { const m = put(tile, stuff(tones[2 - i][0], 0.3, { transparent: true, opacity: 0.85 })); g.add(m); return m })
    // two who run on it: pawns, the real ones sit around
    const pawn = once('runner', () => turned([[0, 0], [0.018, 0], [0.02, 0.008], [0.013, 0.03], [0.009, 0.042], [0.016, 0.05], [0.0195, 0.062], [0.016, 0.075], [0.008, 0.081], [0, 0.082]], 20))
    const people = ['#ff5d86', '#fff3d6'].map((c) => { const m = put(pawn, stuff(c, 0.35)); g.add(m); return m })
    const stay = layers.filter((t) => t[1] > 0.2 && hypot(t[0], t[2]) < 0.2)
    return { root: g, update(t) {
      falling.forEach((m, i) => { const k = (t * 0.55 + i * 0.37) % 1, a = Math.floor(t * 0.55 + i * 0.37) * 2.4 + i; m.position.set(cos(a) * 0.17, 0.27 - 0.23 * k * k - i * 0.03, sin(a) * 0.17); m.rotation.set(k * 1.6, 0, k * 1.1); m.scale.setScalar(1 - 0.5 * k) })
      people.forEach((m, i) => { const w = t * 1.4 + i * 1.7, n = Math.floor(w), k = w - n, A = stay[(n * 5 + i * 7) % stay.length], B = stay[((n + 1) * 5 + i * 7) % stay.length], e = k * k * (3 - 2 * k); m.position.set(A[0] + (B[0] - A[0]) * e, 0.279 + 0.07 * sin(PI * k), A[2] + (B[2] - A[2]) * e) })
    } }
  },

  'ribbon-arena'() {
    const g = new Group()
    const floor = drawn(768, 768, (c, W) => {
      const f = c.createRadialGradient(W / 2, W / 2, 20, W / 2, W / 2, W / 2)
      f.addColorStop(0, '#2c2350'); f.addColorStop(1, '#141026')
      c.fillStyle = f; c.fillRect(0, 0, W, W)
      c.fillStyle = '#6f61b8'
      for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { c.globalAlpha = 0.5; c.beginPath(); c.arc((x + (y % 2) / 2) * 30 + 8, y * 30 + 8, 2.4, 0, 7); c.fill() }
    })
    g.add(put(turned([[0, 0], [0.285, 0], [0.3, 0.008], [0.302, 0.026], [0.29, 0.034], [0.284, 0.03], [0, 0.03]], 64), stuff('#2f2747', 0.35, { clearcoat: 1, envMap: shine() })))
    g.add(put(topped(new CylinderGeometry(0.283, 0.283, 0.004, 64), 0.57, 0.57), new MeshStandardMaterial({ map: floor, roughness: 0.4 }), 0, 0.03))
    g.add(put(once('ring of light', () => new TorusGeometry(0.292, 0.0045, 8, 96).rotateX(PI / 2)), stuff('#ff9ad0', 0.3, { emissive: '#ff4fa3', emissiveIntensity: 1.3 }), 0, 0.034))
    const ways = [['#ffb340', 0.19, 1, 0], ['#3fe0c8', 0.115, -1.35, 2], ['#ff5d86', 0.24, 0.8, 3.4]]
    const spot = (r, a) => [cos(a) * r * (1 + 0.16 * sin(a * 3)), sin(a) * r * (1 + 0.16 * cos(a * 2))]
    const N = 34, SIDES = 8
    const ribbons = ways.map(([color, r, speed, from]) => {
      const geo = new BufferGeometry(), P = new Float32Array((N + 1) * (SIDES + 1) * 3), index = []
      for (let i = 0; i < N; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; index.push(a, a + 1, b, a + 1, b + 1, b) }
      geo.setAttribute('position', new Float32BufferAttribute(P, 3))
      geo.setIndex(index)
      const m = put(geo, new MeshStandardMaterial({ color, roughness: 0.28, emissive: color, emissiveIntensity: 0.25, side: 2, envMap: shine(), envMapIntensity: 0.5 }))
      m.frustumCulled = false
      const head = put(once('head', () => new SphereGeometry(0.025, 20, 14)), m.material), eyes = [-1, 1].map(() => put(once('eye', () => new SphereGeometry(0.0072, 10, 8)), stuff('#1a1426', 0.2)))
      g.add(m, head, ...eyes)
      return { move(t) {
        const p = geo.attributes.position, h = t * speed * 0.55 + from
        for (let i = 0; i <= N; i++) {
          const a = h - (i / N) * 2.6 * Math.sign(speed), [x, z] = spot(r, a), [x2, z2] = spot(r, a + 0.01 * Math.sign(speed)), l = hypot(x2 - x, z2 - z), nx = -(z2 - z) / l, nz = (x2 - x) / l
          const R = 0.021 * (1 - (i / N) ** 3 * 0.8)
          for (let j = 0; j <= SIDES; j++) { const b = (j / SIDES) * PI * 2; p.setXYZ(i * (SIDES + 1) + j, x + nx * cos(b) * R, 0.047 + sin(b) * R * 0.9, z + nz * cos(b) * R) }
          if (!i) { head.position.set(x, 0.049, z); eyes.forEach((e, k) => { const o = k ? 1 : -1; e.position.set(x + nx * o * 0.012 + ((x2 - x) / l) * 0.017, 0.063, z + nz * o * 0.012 + ((z2 - z) / l) * 0.017) }) }
        }
        p.needsUpdate = true
        geo.computeVertexNormals()
      } }
    })
    const dots = Array.from({ length: 34 }, (_, i) => { const a = i * 2.39996, r = 0.26 * Math.sqrt((i + 0.5) / 34); return [cos(a) * r, 0.041, sin(a) * r, 0, 0.7 + (i % 3) * 0.25, ['#ffd76a', '#8fe9ff', '#ff9ad0'][i % 3]] })
    g.add(many(once('dot', () => new SphereGeometry(0.0062, 10, 8)), stuff('#ffffff', 0.3, { emissive: '#ffffff', emissiveIntensity: 0.12 }), dots))
    return { root: g, update(t) { ribbons.forEach((r) => r.move(t)) } }
  },

  chess() {
    const g = new Group(), w = 0.46, s = 0.42 / 8, top = once('chess top', () => board('#ecd0a0', '#7a4a2b', 8))
    g.add(put(plate(w, w, 0.032, 0.014, 0.005), stuff('#4a2a1a', 0.35, { clearcoat: 0.7, envMap: shine() })))
    g.add(put(topped(plate(0.42, 0.42, 0.003, 0.002, 0.0008), 0.42, 0.42), new MeshPhysicalMaterial({ map: top, roughness: 0.35, clearcoat: 0.6, envMap: shine() }), 0, 0.032))
    const foot = [[0, 0], [0.019, 0], [0.0205, 0.004], [0.019, 0.009], [0.0145, 0.012]]
    const shapes = {
      pawn: turned([...foot, [0.008, 0.022], [0.0062, 0.032], [0.0105, 0.035], [0.0062, 0.038], [0.0102, 0.045], [0.0106, 0.051], [0.0072, 0.058], [0, 0.0605]], 22),
      rook: turned([...foot, [0.0115, 0.02], [0.0102, 0.046], [0.0145, 0.05], [0.0145, 0.064], [0.01, 0.064], [0.01, 0.058], [0, 0.058]], 22),
      bishop: turned([...foot, [0.0085, 0.028], [0.0066, 0.048], [0.0118, 0.0515], [0.0068, 0.055], [0.0112, 0.066], [0.0098, 0.076], [0.004, 0.084], [0.0042, 0.089], [0, 0.0915]], 22),
      queen: turned([...foot, [0.0095, 0.03], [0.0072, 0.06], [0.0135, 0.064], [0.0082, 0.068], [0.0145, 0.093], [0.0115, 0.091], [0.006, 0.097], [0.0045, 0.103], [0, 0.105]], 22),
      king: turned([...foot, [0.0102, 0.03], [0.0078, 0.066], [0.0142, 0.07], [0.0088, 0.074], [0.0138, 0.098], [0.0098, 0.104], [0, 0.106]], 22),
    }
    const white = stuff('#f6e7c8', 0.3, { clearcoat: 0.8, envMap: shine() }), black = stuff('#3a2320', 0.28, { clearcoat: 1, envMap: shine() })
    // a well known middle of a game: both have castled
    const men = [['rook', 'a1 f1', 'a8 f8'], ['bishop', 'c4 e3', 'c8 e7'], ['queen', 'd1', 'd8'], ['king', 'g1', 'g8'], ['pawn', 'a2 b2 c2 e4 f2 g2 h3', 'a6 b7 c7 d6 f7 g7 h7']]
    const square = (q) => [('abcdefgh'.indexOf(q[0]) - 3.5) * s, 0.035, (4.5 - q[1]) * s]
    for (const [name, ours, theirs] of men) for (const [list, m] of [[ours, white], [theirs, black]]) g.add(many(shapes[name], m, list.split(' ').map((q) => square(q))))
    for (const [list, m] of [['g1', white], ['g8', black]]) { const [x, , z] = square(list); g.add(put(new BoxGeometry(0.0035, 0.016, 0.0035), m, x, 0.148, z), put(new BoxGeometry(0.0115, 0.0035, 0.0035), m, x, 0.15, z)) }
    // knights: a head from a drawn side
    const horse = once('horse', () => {
      const h = new Shape()
      h.moveTo(-0.012, 0); h.bezierCurveTo(-0.016, 0.02, -0.006, 0.026, -0.0075, 0.036); h.lineTo(-0.018, 0.031); h.lineTo(-0.021, 0.039); h.lineTo(-0.0075, 0.056); h.lineTo(-0.003, 0.064); h.lineTo(0.0015, 0.0565); h.bezierCurveTo(0.013, 0.05, 0.0145, 0.02, 0.0125, 0); h.closePath()
      const e = new ExtrudeGeometry(h, { depth: 0.007, bevelEnabled: true, bevelSize: 0.0028, bevelThickness: 0.0036, bevelSegments: 3 })
      e.translate(0, 0.01, -0.0035); e.rotateY(PI / 2)
      return e
    })
    const base = turned([...foot, [0, 0.013]], 22)
    for (const [list, m, a] of [['c3 f3', white, PI], ['c6 f6', black, 0]]) { const spots = list.split(' ').map((q) => [...square(q), a]); g.add(many(base, m, spots), many(horse, m, spots)) }
    return { root: g }
  },

  'connect-four'() {
    const g = new Group(), s = 0.062, w = 7 * s + 0.03, h = 6 * s + 0.03
    const blue = stuff('#2f62d9', 0.3, { clearcoat: 1, envMap: shine() })
    const front = rounded(w, h, 0.02)
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const p = new Path(); p.absarc((i - 3) * s, (j - 2.5) * s, s * 0.4, 0, PI * 2); front.holes.push(p) }
    const wall = put(new ExtrudeGeometry(front, { depth: 0.022, bevelEnabled: true, bevelSize: 0.0025, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 14 }), blue, 0, h / 2 + 0.03, -0.011)
    g.add(wall)
    for (const o of [-1, 1]) g.add(put(plate(0.03, 0.17, 0.03, 0.012, 0.006), blue, o * (w / 2 - 0.005), 0), put(new BoxGeometry(0.022, h + 0.03, 0.036), blue, o * (w / 2 + 0.006), h / 2 + 0.018))
    const disc = once('disc', () => { const d = turned([[0, -0.007], [s * 0.4, -0.007], [s * 0.455, -0.004], [s * 0.455, 0.004], [s * 0.4, 0.007], [s * 0.3, 0.007], [s * 0.28, 0.005], [0, 0.005]], 30); d.rotateX(PI / 2); return d })
    const game = ['yrr', 'ryy', 'yrryr', 'ryyr', 'yr', 'r', ''], tones = { r: '#ff5168', y: '#ffc53d' }
    const discs = game.flatMap((col, i) => [...col].map((c, j) => [(i - 3) * s, 0.03 + 0.015 + (j + 0.5) * s, 0, 0, 1, tones[c]]))
    g.add(many(disc, stuff('#ffffff', 0.32, { clearcoat: 0.8, envMap: shine() }), discs))
    const drop = put(disc, stuff('#ffc53d', 0.32, { clearcoat: 0.8, envMap: shine() }))
    g.add(drop, put(disc, stuff('#ff5168', 0.32, { clearcoat: 0.8, envMap: shine() }), 0.13, 0.008, 0.13), put(disc, stuff('#ffc53d', 0.33, { clearcoat: 0.8, envMap: shine() }), -0.12, 0.008, 0.14))
    g.children.slice(-2).forEach((m) => { m.rotation.x = PI / 2 })
    return { root: g, update(t) { const k = (t % 3.4) / 3.4, low = 0.045 + 1.5 * s, high = 0.03 + h + 0.05, f = Math.max(0, (k - 0.35) * 3.4), y = high - 1.6 * f * f; drop.position.set(1 * 2 * s, y > low ? y : low + abs(sin((f - Math.sqrt((high - low) / 1.6)) * 9)) * 0.03 * Math.max(0, 1 - (f - 0.4) * 2), 0); drop.visible = k < 0.97 } }
  },

  reversi() {
    const g = new Group(), s = 0.42 / 8
    g.add(put(plate(0.48, 0.48, 0.034, 0.02, 0.008), stuff('#3b241a', 0.35, { clearcoat: 0.7, envMap: shine() })))
    const felt = once('felt', () => drawn(768, 768, (c, W) => {
      c.fillStyle = '#17805c'; c.fillRect(0, 0, W, W)
      for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? '#ffffff0b' : '#0000000e'; c.fillRect((i * 97.3) % W, (i * 57.9) % W, 2, 2) }
      c.strokeStyle = '#0a4a36'; c.lineWidth = 5
      for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 96, 0); c.lineTo(i * 96, W); c.moveTo(0, i * 96); c.lineTo(W, i * 96); c.stroke() }
      c.fillStyle = '#0a4a36'; for (const x of [2, 6]) for (const y of [2, 6]) { c.beginPath(); c.arc(x * 96, y * 96, 9, 0, 7); c.fill() }
    }))
    g.add(put(topped(plate(0.42, 0.42, 0.003, 0.002, 0.0008), 0.42, 0.42), new MeshStandardMaterial({ map: felt, roughness: 0.95 }), 0, 0.034))
    const half = once('half disc', () => turned([[0, 0.0045], [0.017, 0.0045], [0.0205, 0.003], [0.0215, 0]], 32)), other = once('other half', () => turned([[0.0215, 0], [0.0205, -0.003], [0.017, -0.0045], [0, -0.0045]], 32))
    const ink = stuff('#17141f', 0.25, { clearcoat: 1, envMap: shine() }), bone = stuff('#fbf4e6', 0.25, { clearcoat: 1, envMap: shine() })
    const rows = ['........', '...o....', '..xoo...', '.xxxoo..', '..oxoo..', '..xxxo..', '...x....', '........'], tops = { x: [], o: [] }
    rows.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.' && !(i === 4 && j === 4)) tops[c].push([(i - 3.5) * s, 0.043, (j - 3.5) * s]) }))
    g.add(many(half, ink, tops.x), many(other, bone, tops.x), many(half, bone, tops.o), many(other, ink, tops.o))
    const flip = new Group()
    flip.add(put(half, bone), put(other, ink))
    flip.position.set(0.5 * s, 0.043, 0.5 * s)
    g.add(flip)
    return { root: g, update(t) { const k = Math.min(1, (t % 2.6) / 0.6), n = Math.floor(t / 2.6), e = k * k * (3 - 2 * k); flip.rotation.x = (n + e) * PI; flip.position.y = 0.043 + 0.055 * sin(PI * e) } }
  },

  checkers() {
    const g = new Group(), s = 0.42 / 8
    g.add(put(plate(0.47, 0.47, 0.032, 0.016, 0.006), stuff('#54231f', 0.35, { clearcoat: 0.7, envMap: shine() })))
    g.add(put(topped(plate(0.42, 0.42, 0.003, 0.002, 0.0008), 0.42, 0.42), new MeshPhysicalMaterial({ map: once('checkers top', () => board('#f0d9b0', '#8e3b32', 8)), roughness: 0.4, clearcoat: 0.5, envMap: shine() }), 0, 0.032))
    const man = once('man', () => turned([[0, 0], [0.019, 0], [0.0215, 0.002], [0.0215, 0.009], [0.0195, 0.0115], [0.0165, 0.0115], [0.0155, 0.0095], [0.0105, 0.0095], [0.0095, 0.0115], [0, 0.0115]], 32))
    const A = [], B = [], spot = (i, j, up = 0) => [(i - 3.5) * s, 0.035 + up, (j - 3.5) * s]
    for (const [i, j] of [[1, 0], [3, 0], [7, 0], [0, 1], [2, 1], [6, 1], [3, 2], [5, 2], [2, 3]]) A.push(spot(i, j))
    for (const [i, j] of [[0, 7], [4, 7], [6, 7], [1, 6], [5, 6], [7, 6], [2, 5], [6, 5], [5, 4]]) B.push(spot(i, j))
    A.push(spot(7, 0, 0.0115)); B.push(spot(0, 7, 0.0115)) // kings are two high
    const ink = stuff('#2a1a1e', 0.3, { clearcoat: 1, envMap: shine() }), cream = stuff('#ffe7bd', 0.3, { clearcoat: 1, envMap: shine() })
    const jump = put(man, cream)
    g.add(many(man, ink, A), many(man, cream, B), jump)
    return { root: g, update(t) { const k = Math.min(1, Math.max(0, (t % 3) - 0.6) / 0.5), n = Math.floor(t / 3) % 2, e = k * k * (3 - 2 * k), u = n ? 1 - e : e, P = spot(1, 4), Q = spot(3, 2); jump.position.set(P[0] + (Q[0] - P[0]) * u, 0.035 + 0.07 * sin(PI * e), P[2] + (Q[2] - P[2]) * u) } }
  },
}

const free = new Map() // models nobody shows at the moment
export default function mini(id) {
  const m = free.get(id)?.pop() ?? { root: new Group(), ...MINIS[id]?.() }
  m.root.position.set(0, 0, 0)
  m.root.rotation.set(0, 0, 0)
  m.root.scale.setScalar(1)
  m.update?.(0.4)
  return { ...m, release() { m.root.removeFromParent(); free.set(id, [...(free.get(id) ?? []), m]) } }
}

export function makeMini(game, day) {
  const scene = new Scene(), camera = new PerspectiveCamera(22, 1, 0.1, 10), thing = mini(game), floor = new Mesh(new CircleGeometry(0.7, 40).rotateX(-PI / 2), new ShadowMaterial({ opacity: day ? 0.2 : 0.45 }))
  const sun = new DirectionalLight('#ffe2b4', day ? 2.6 : 2.9), rim = new DirectionalLight('#ff86b4', day ? 0.8 : 1.8)
  sun.position.set(-0.9, 1.7, 1.1)
  rim.position.set(1.2, 0.8, -1.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0006
  Object.assign(sun.shadow.camera, { left: -0.6, right: 0.6, top: 0.6, bottom: -0.6, near: 0.5, far: 4 })
  floor.receiveShadow = true
  scene.add(new HemisphereLight(day ? '#ffffff' : '#b9bff5', '#6a4a48', day ? 2 : 1.3), sun, rim, floor, thing.root)
  let turn = -0.35
  return {
    scene, camera, ready: null,
    fit(aspect) {
      const d = (['chess', 'reversi', 'checkers'].includes(game) ? 1.55 : 1.95) / Math.min(1, aspect / 1.25), high = game === 'connect-four' ? 0.2 : game === 'thin-floor' ? 0.14 : 0.03
      camera.aspect = aspect
      camera.position.set(0, high + d * 0.46, d * 0.89)
      camera.lookAt(0, high, 0)
      camera.updateProjectionMatrix()
    },
    update(dt, now) { turn += dt * 0.35; thing.root.rotation.y = game === 'connect-four' ? sin(turn) * 0.6 : turn; if (dt) thing.update?.(now) },
    dispose() { thing.release(); floor.geometry.dispose(); floor.material.dispose(); sun.shadow.map?.dispose() },
  }
}

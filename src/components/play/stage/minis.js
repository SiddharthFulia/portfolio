// The games as things that stand on a table: a small model of each, about 60 cm
// wide, on y = 0. Made once from simple shapes and shared by all the tables.
//
//   makeMini('chess', day)       a scene for studio.js with one of them alone
//   const m = mini('chess')      m.root, m.update(now) where something moves, m.release()
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight, InstancedMesh,
  LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Path, PerspectiveCamera, Quaternion, Scene, ShadowMaterial, Shape, SphereGeometry, SRGBColorSpace,
  TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import floorPicture from '../games/ribbon-arena/floor'
import { DYES } from '../games/row-rush/cloth'
import { PLAIN, shine } from './studio'

const { sin, cos, PI, abs, hypot } = Math
const known = new Map()
const once = (key, make) => { if (!known.has(key)) known.set(key, make()); return known.get(key) }
const stuff = (color, roughness = 0.5, more) => once(`${color} ${roughness} ${Object.entries(more ?? {}).map(([k, v]) => k + (v?.uuid ?? v))}`, () => new (more?.clearcoat || more?.transmission ? MeshPhysicalMaterial : MeshStandardMaterial)({ color, roughness, ...more }))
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
/** The star of two triangles, its points R away from the middle. */
const star = (R) => new Shape(Array.from({ length: 12 }, (_, i) => { const a = (i * PI) / 6, r = i % 2 ? R : R / Math.sqrt(3); return new Vector2(cos(a) * r, sin(a) * r) }))
/** A lying plate with rounded corners and soft edges, its top at h. */
const plate = (w, d, h, r, soft = 0.006, holes) => {
  const s = new Shape(rounded(w - soft * 2, d - soft * 2, r).getPoints(10).slice(0, -1)) // the first point twice would tear the edge there
  if (holes) s.holes.push(...holes)
  return lying(s, h, soft)
}
const lying = (s, h, soft) => {
  const g = new ExtrudeGeometry(s, { depth: Math.max(0.0005, h - soft * 2), bevelEnabled: true, bevelSize: soft, bevelThickness: soft, bevelSegments: 3, curveSegments: 10 })
  g.rotateX(-PI / 2)
  g.translate(0, soft, 0)
  return toCreasedNormals(g, 0.2) // round along a corner, or one flat piece of it catches a whole lamp
}
const turned = (points, n = 28) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), n)
const drawn = (w, h, draw) => {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d', PLAIN), w, h)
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
    const g = new Group(), w = 0.6, d = 0.36, high = 0.058, goal = 0.062, sides = [new Color('#ffab3d'), new Color('#fff2e0'), new Color('#46bdff')]
    // Amber on one side, blue on the other, as in the game.
    const tinted = (geo) => {
      const p = geo.attributes.position, c = new Float32Array(p.count * 3), t = new Color()
      for (let i = 0; i < p.count; i++) { const k = Math.max(-1, Math.min(1, p.getX(i) / 0.16)); t.copy(sides[1]).lerp(sides[k < 0 ? 0 : 2], abs(k)); c.set([t.r, t.g, t.b], i * 3) }
      geo.setAttribute('color', new Float32BufferAttribute(c, 3))
      return geo
    }
    const top = drawn(1200, 720, (c, W, H) => {
      const f = c.createLinearGradient(0, 0, W, 0), line = c.createLinearGradient(0, 0, W, 0)
      for (const [k, back, color] of [[0, '#7a4310', '#ffab3d'], [0.3, '#1a1009', '#ffab3d'], [0.5, '#0a0a0e', '#fff2e0'], [0.7, '#07131f', '#46bdff'], [1, '#0d4d7c', '#46bdff']]) { f.addColorStop(k, back); line.addColorStop(k, color) }
      c.fillStyle = f; c.fillRect(0, 0, W, H)
      c.fillStyle = c.strokeStyle = line
      const ring = (x, r, wide) => { c.lineWidth = wide; c.beginPath(); c.arc(x, H / 2, r, 0, 7); c.stroke() }
      c.globalAlpha = 0.35
      for (let x = 60; x < W; x += 60) for (let y = 60; y < H; y += 60) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill() }
      for (let r = 80; r < 190; r += 22) for (const x of [0, W]) ring(x, r, 2.5)
      for (let i = 0; i < 48; i++) { const a = (i / 48) * PI * 2; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 + cos(a) * 34, H / 2 + sin(a) * 34); c.lineTo(W / 2 + cos(a) * 104, H / 2 + sin(a) * 104); c.stroke() }
      c.globalAlpha = 1
      for (const x of [0, W]) ring(x, 200, 7)
      ring(W / 2, 108, 8); ring(W / 2, 22, 6); ring(W * 0.27, 26, 6); ring(W * 0.73, 26, 6)
      c.lineWidth = 8
      for (const [a, b] of [[0, H / 2 - 108], [H / 2 + 108, H]]) { c.beginPath(); c.moveTo(W / 2, a); c.lineTo(W / 2, b); c.stroke() }
      c.beginPath(); c.roundRect(22, 22, W - 44, H - 44, 78); c.stroke()
    })
    const dark = stuff('#0c0e16', 0.16, { clearcoat: 1, envMap: shine() }), light = once('light of the table', () => new MeshBasicMaterial({ vertexColors: true }))
    const line = (points, r, y, closed, material) => put(tinted(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(p.x, y, p.y)), closed), 200, r, 8, closed)), material)
    g.add(put(plate(w + 0.12, d + 0.07, high, 0.085, 0.006), dark))
    g.add(line(rounded(w + 0.122, d + 0.072, 0.09).getSpacedPoints(120).slice(0, -1), 0.0028, high - 0.004, true, light))
    g.add(put(topped(plate(w, d, 0.006, 0.07, 0.001), w, d), new MeshPhysicalMaterial({ map: top, roughness: 0.14, clearcoat: 1, envMap: shine(), envMapIntensity: 0.6, emissive: '#ffffff', emissiveMap: top, emissiveIntensity: 0.75 }), 0, high - 0.002))
    // the rim, open at both goals, with a line of light on it
    const x = w / 2 + 0.004, z = d / 2 + 0.004, r = 0.075
    for (const s of [-1, 1]) {
      const way = new Path()
      way.moveTo(-x, s * goal); way.lineTo(-x, s * (z - r)); way.quadraticCurveTo(-x, s * z, -x + r, s * z)
      way.lineTo(x - r, s * z); way.quadraticCurveTo(x, s * z, x, s * (z - r)); way.lineTo(x, s * goal)
      const points = way.getSpacedPoints(90)
      g.add(line(points, 0.0105, high + 0.009, false, once('rim', () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.9, envMap: shine(), envMapIntensity: 1.6 }))), line(points, 0.003, high + 0.0195, false, light))
      const hole = put(plate(0.034, goal * 2, 0.002, 0.008, 0.0005), stuff(s < 0 ? '#ffab3d' : '#46bdff', 0.5, { emissive: s < 0 ? '#ff9a1f' : '#2fa8ff', emissiveIntensity: 0.7 }), s * (w / 2 + 0.026), high)
      hole.castShadow = false
      g.add(hole)
    }
    const mallet = once('mallet', () => turned([[0, 0], [0.038, 0], [0.0415, 0.004], [0.0415, 0.013], [0.037, 0.018], [0.029, 0.014], [0.018, 0.013], [0.0135, 0.02], [0.0125, 0.034], [0.0155, 0.04], [0.0145, 0.048], [0.008, 0.052], [0, 0.053]], 40))
    const [a, b] = ['#ffab3d', '#46bdff'].map((color) => put(mallet, stuff(color, 0.2, { clearcoat: 1, metalness: 0.55, envMap: shine(), envMapIntensity: 1.5, emissive: color, emissiveIntensity: 0.25 }))), on = high + 0.005
    const puck = put(new CylinderGeometry(0.023, 0.023, 0.009, 32), stuff('#fffaf0', 0.2, { emissive: '#fff2e0', emissiveIntensity: 0.9 }))
    g.add(a, b, puck)
    // The puck goes round between two bands, the mallets meet it.
    const saw = (v) => abs(((v % 2) + 2) % 2 - 1) * 2 - 1
    return { root: g, update(t) { const px = saw(t * 0.62), pz = saw(t * 0.41 + 0.3); puck.position.set(px * 0.195, on + 0.005, pz * 0.125); a.position.set(-0.232 + 0.02 * Math.max(0, -px), on, pz * 0.105); b.position.set(0.232 - 0.02 * Math.max(0, px), on, pz * 0.105) } }
  },

  // The harbour: platforms of planks over the water, in two floors.
  'thin-floor'() {
    const g = new Group(), s = 0.078, wood = ['#e0a868', '#d08f52', '#e8b679', '#c98549']
    const planks = (cracked) => drawn(256, 256, (c, W) => {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = wood[i]; c.fillRect(0, i * 64, W, 64)
        for (let k = 0; k < 9; k++) { c.fillStyle = k % 2 ? '#ffffff14' : '#5a2c0c1c'; c.fillRect(0, i * 64 + ((k * 37 + i * 23) % 60), W, 2) }
        c.fillStyle = '#5b3216'; c.fillRect(0, i * 64 - 3, W, 6)
      }
      if (!cracked) return
      c.strokeStyle = '#1d120a'; c.lineWidth = 6; c.beginPath()
      for (const way of [[0, 70, 60, 90, 110, 60, 160, 100, 256, 80], [110, 60, 90, 0], [60, 90, 40, 170, 90, 256], [160, 100, 170, 180, 256, 200], [40, 170, 0, 190], [170, 180, 120, 210, 130, 256], [160, 100, 200, 30, 190, 0]]) for (let i = 0; i < way.length; i += 2) c[i ? 'lineTo' : 'moveTo'](way[i], way[i + 1])
      c.stroke()
    })
    const sea = drawn(512, 420, (c, W, H) => {
      const f = c.createLinearGradient(0, 0, W, H)
      f.addColorStop(0, '#1b7f8c'); f.addColorStop(0.5, '#2aa3a5'); f.addColorStop(1, '#176a80')
      c.fillStyle = f; c.fillRect(0, 0, W, H)
      c.strokeStyle = '#a9f0e4'; c.lineWidth = 2.4
      for (let i = 0; i < 130; i++) { const x = (i * 97.3) % W, y = (i * 61.7) % H, l = 14 + (i % 5) * 7; c.globalAlpha = 0.18 + (i % 4) * 0.08; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 7, x + l, y + (i % 3) * 3); c.stroke() }
    })
    g.add(put(plate(0.62, 0.5, 0.018, 0.06, 0.006), stuff('#4a2a1c', 0.4, { clearcoat: 0.6, envMap: shine() })))
    g.add(put(topped(plate(0.595, 0.475, 0.026, 0.05, 0.004), 0.595, 0.475), new MeshPhysicalMaterial({ map: sea, roughness: 0.14, clearcoat: 1, envMap: shine(), emissive: '#ffffff', emissiveMap: sea, emissiveIntensity: 0.16 }), 0, 0.012))

    const tile = once('planks', () => new BoxGeometry(s * 0.955, 0.013, s * 0.955)), floors = [0.105, 0.2], whole = [], worn = []
    const middle = (i, j) => [(i - 2.5) * s + (i < 3 ? -0.012 : 0.012), (j - 1.5) * s + (j < 2 ? -0.012 : 0.012)]
    const gone = new Set(['0 1 1', '0 4 2', '0 5 0', '1 1 0', '1 2 3', '1 4 1', '1 5 1', '1 0 3']), crack = new Set(['1 1 1', '1 4 2', '0 2 2'])
    for (let l = 0; l < 2; l++) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const id = `${l} ${i} ${j}`, [x, z] = middle(i, j)
      if (!gone.has(id)) (crack.has(id) ? worn : whole).push([x, floors[l], z, (i + j) % 2 ? PI / 2 : 0, 1, ['#fff6ea', '#ffe9d2', '#ffffff'][(i * 2 + j) % 3]])
    }
    const plain = new MeshStandardMaterial({ map: planks(false), roughness: 0.75 }), torn = new MeshStandardMaterial({ map: planks(true), roughness: 0.75 })
    g.add(many(tile, plain, whole), many(tile, torn, worn))
    // posts and beams carry four platforms
    const posts = [], long = [], wide = []
    for (const i of [0, 3]) for (const j of [0, 2]) {
      const [x0, z0] = middle(i, j), [x1, z1] = middle(i + 2, j + 1), h = s / 2 + 0.002
      for (const x of [x0 - h, x1 + h]) { for (const z of [z0 - h, z1 + h]) posts.push([x, 0.115, z]); for (const y of floors) wide.push([x, y - 0.011, (z0 + z1) / 2]) }
      for (const z of [z0 - h, z1 + h]) for (const y of floors) long.push([(x0 + x1) / 2, y - 0.011, z])
    }
    const beam = stuff('#8a4f28', 0.8)
    g.add(many(once('post', () => new CylinderGeometry(0.0062, 0.0072, 0.2, 10)), stuff('#4a2714', 0.8), posts), many(once('cap', () => new CylinderGeometry(0.0085, 0.0085, 0.008, 12)), stuff('#f3ead8', 0.6), posts.map(([x, , z]) => [x, 0.218, z])))
    g.add(many(once('long beam', () => new BoxGeometry(s * 3, 0.007, 0.007)), beam, long), many(once('wide beam', () => new BoxGeometry(0.007, 0.007, s * 2)), beam, wide))
    // a small sailing boat
    const boat = new Group(), hull = new Shape(), sail = new Shape()
    hull.moveTo(-0.055, 0); hull.quadraticCurveTo(-0.045, 0.026, 0, 0.026); hull.quadraticCurveTo(0.045, 0.024, 0.066, 0); hull.quadraticCurveTo(0.045, -0.024, 0, -0.026); hull.quadraticCurveTo(-0.045, -0.026, -0.055, 0)
    sail.moveTo(0, 0); sail.lineTo(0, 0.1); sail.quadraticCurveTo(-0.022, 0.04, -0.052, 0.004)
    const flat = (shape, depth, k) => new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 }).rotateX(-PI / 2).scale(k, 1, k)
    boat.add(put(flat(hull, 0.018, 1), stuff('#d8432f', 0.45)), put(flat(hull, 0.003, 1.05), stuff('#fbf1dd', 0.5), 0, 0.017), put(flat(hull, 0.002, 0.82), stuff('#d9a866', 0.7), 0, 0.02))
    boat.add(put(new CylinderGeometry(0.0022, 0.0028, 0.125, 8), stuff('#5b3216', 0.7), 0.012, 0.08), put(new ExtrudeGeometry(sail, { depth: 0.0012, bevelEnabled: false }), stuff('#fff6e4', 0.8), 0.009, 0.034))
    g.add(boat)
    // two that are falling, and two who run
    const falling = [0, 1].map(() => { const m = put(tile, torn); g.add(m); return m }), holes = [middle(1, 0), middle(4, 1), middle(2, 3), middle(5, 1)]
    const body = once('runner', () => turned([[0, 0], [0.013, 0], [0.0175, 0.008], [0.0165, 0.022], [0.0115, 0.036], [0.006, 0.042], [0, 0.043]], 22)), ball = once('face', () => new SphereGeometry(0.0165, 22, 16)), hair = once('hair', () => new SphereGeometry(0.0178, 22, 12, 0, PI * 2, 0, PI * 0.5))
    const people = [['#ff4f86', '#c98a62', '#2d1a14'], ['#fff3d6', '#f0c3a0', '#c8562f']].map(([coat, skin, top]) => {
      const p = new Group(), cap = put(hair, stuff(top, 0.7), 0, 0.055)
      cap.rotation.x = -0.35
      p.add(put(body, stuff(coat, 0.45)), put(ball, stuff(skin, 0.6), 0, 0.053), cap)
      g.add(p)
      return p
    })
    const round = [[[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [2, 1], [1, 1], [0, 1]], [[3, 0], [4, 0], [5, 0], [4, 0], [3, 1], [3, 2], [3, 3], [4, 3], [5, 3], [5, 2], [4, 2], [3, 1]]].map((way) => way.map(([i, j]) => middle(i, j)))
    return { root: g, update(t) {
      boat.position.set(-0.19 + 0.012 * sin(t * 0.5), 0.032 + 0.0016 * sin(t * 1.7), 0.215); boat.rotation.set(0.05 * sin(t * 1.3), 0.12, 0.03 * sin(t * 1.7 + 1))
      falling.forEach((m, i) => { const v = t * 0.5 + i * 0.5, k = v % 1, [x, z] = holes[(Math.floor(v) * 2 + i) % 4]; m.position.set(x, 0.2 - 0.17 * k * k, z); m.rotation.set(k * 1.2, 0, k * 0.8); m.scale.setScalar(k < 0.75 ? 1 : 1 - (k - 0.75) * 3.9) })
      people.forEach((p, i) => { const way = round[i], v = t * 1.5 + i * 2.6, n = Math.floor(v), k = v - n, A = way[n % way.length], B = way[(n + 1) % way.length], e = k * k * (3 - 2 * k); p.position.set(A[0] + (B[0] - A[0]) * e, 0.2065 + 0.045 * sin(PI * k), A[1] + (B[1] - A[1]) * e); p.rotation.y = Math.atan2(B[0] - A[0], B[1] - A[1]) })
    } }
  },

  // The arena: a floor of planks with a star, a rail with bulbs, satin and lights.
  'ribbon-arena'() {
    const g = new Group(), R = 0.284, N = 56, ACROSS = 4, wide = 0.0165, floor = once('floor of the arena', () => floorPicture(1024, PLAIN))
    g.add(put(turned([[0, 0], [0.312, 0], [0.318, 0.006], [0.316, 0.022], [0.302, 0.03], [0, 0.03]], 72), stuff('#24131a', 0.45, { clearcoat: 0.5, envMap: shine() })))
    g.add(put(topped(new CylinderGeometry(R, R, 0.004, 80), R * 2, R * 2), new MeshStandardMaterial({ map: floor, roughness: 0.42, envMap: shine(), envMapIntensity: 0.5, emissive: '#ffffff', emissiveMap: floor, emissiveIntensity: 0.55 }), 0, 0.03))
    g.add(put(once('rail', () => new TorusGeometry(0.293, 0.0085, 14, 120).rotateX(PI / 2)), stuff('#d7a24e', 0.24, { metalness: 0.85, envMap: shine(), envMapIntensity: 1.7, emissive: '#5a3510', emissiveIntensity: 0.7 }), 0, 0.037))
    g.add(many(once('bulb', () => new SphereGeometry(0.0052, 12, 8)), stuff('#fff0d2', 0.4, { emissive: '#ffd79a', emissiveIntensity: 1.1 }), Array.from({ length: 40 }, (_, i) => [cos((i / 40) * PI * 2) * 0.293, 0.047, sin((i / 40) * PI * 2) * 0.293])))
    const glow = once('glow', () => drawn(128, 128, (c) => { const f = c.createRadialGradient(64, 64, 2, 64, 64, 63); f.addColorStop(0, '#ffffff'); f.addColorStop(0.22, '#ffffff88'); f.addColorStop(1, '#ffffff00'); c.fillStyle = f; c.fillRect(0, 0, 128, 128) }))

    const satin = (color, second, kind) => drawn(64, 1024, (c, W, H) => {
      c.fillStyle = color; c.fillRect(0, 0, W, H)
      c.fillStyle = second
      if (kind === 1) c.fillRect(27, 0, 10, H)
      if (kind === 2) { c.fillRect(17, 0, 7, H); c.fillRect(40, 0, 7, H) }
      if (kind === 4) for (let y = 30; y < H; y += 62) { c.beginPath(); c.ellipse(32, y, 11, 13, 0, 0, 7); c.fill() }
      c.fillRect(3, 0, 5, H); c.fillRect(W - 8, 0, 5, H)
      const f = c.createLinearGradient(0, 0, W, 0)
      f.addColorStop(0, '#0000003c'); f.addColorStop(0.4, '#ffffff40'); f.addColorStop(1, '#00000030')
      c.fillStyle = f; c.fillRect(0, 0, W, H)
    })
    // One path in three sizes: the ribbons never cross.
    const spot = (r, a) => { const wave = r * (1 + 0.075 * sin(a * 3 + 0.6)); return [cos(a) * wave, sin(a) * wave] }
    const ribbons = [['#ffb02e', '#ffe9bd', 1, 0.228, 0.8, 3.4], ['#2fd3e6', '#d3f7f4', 2, 0.164, -1, 0.6], ['#ff4f86', '#ffd3d8', 4, 0.098, 1.35, 5]].map(([color, second, kind, r, speed, from]) => {
      const geo = new BufferGeometry(), index = [], uv = [], cols = ACROSS + 1
      for (let i = 0; i <= N; i++) for (let j = 0; j < cols; j++) { uv.push(j / ACROSS, i / N); if (i < N && j < ACROSS) { const a = i * cols + j; index.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1) } }
      geo.setAttribute('position', new Float32BufferAttribute(new Float32Array((N + 1) * cols * 3), 3))
      geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      geo.setIndex(index)
      const map = satin(color, second, kind), m = put(geo, new MeshStandardMaterial({ map, roughness: 0.34, side: 2, envMap: shine(), envMapIntensity: 0.6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.3 }))
      m.frustumCulled = false
      const head = put(once('light of a head', () => new SphereGeometry(0.0095, 18, 12)), stuff('#ffffff', 0.4, { emissive: '#ffffff', emissiveIntensity: 1 })), halo = put(once('light on the floor', () => new CircleGeometry(0.05, 32).rotateX(-PI / 2)), new MeshBasicMaterial({ map: glow, color, transparent: true, blending: AdditiveBlending, depthWrite: false }))
      halo.castShadow = halo.receiveShadow = false
      g.add(m, head, halo)
      const way = Math.sign(speed), long = 0.52 / r
      return { move(t) {
        const p = geo.attributes.position, h = t * speed * 0.5 + from
        for (let i = 0; i <= N; i++) {
          const k = i / N, a = h - k * long * way, [x, z] = spot(r, a), [x2, z2] = spot(r, a + 0.01 * way), l = hypot(x2 - x, z2 - z), nx = -(z2 - z) / l, nz = (x2 - x) / l
          const half = wide * Math.min(1, 0.45 + k * 9, (1 - k) * 7), y = 0.041 + 0.005 * (1 + sin(k * 17 - t * 3.2)), lean = 0.0045 * sin(k * 11 - t * 2.4)
          for (let j = 0; j < cols; j++) { const o = (j / ACROSS) * 2 - 1; p.setXYZ(i * cols + j, x + nx * o * half, y + lean * o + 0.0035 * (1 - o * o), z + nz * o * half) }
          if (!i) { head.position.set(x, y + 0.005, z); halo.position.set(x, 0.0338, z) }
        }
        p.needsUpdate = true
        geo.computeVertexNormals()
      } }
    })
    const dots = Array.from({ length: 17 }, (_, i) => { const a = i * 2.39996 + 0.6, r = 0.255 * Math.sqrt((i + 0.6) / 17); return [cos(a) * r, 0.04, sin(a) * r, 0, i % 6 === 5 ? 1.35 : 1, i % 6 === 5 ? '#ff8fa8' : '#ffc56b'] })
    g.add(many(once('spark', () => new SphereGeometry(0.0046, 12, 8)), stuff('#fffaf0', 0.4, { emissive: '#fff2dc', emissiveIntensity: 0.9 }), dots))
    const halos = many(new CircleGeometry(0.024, 20).rotateX(-PI / 2), new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false }), dots.map((p) => [p[0], 0.0335, p[2], 0, p[4], p[5]]))
    halos.castShadow = halos.receiveShadow = false
    g.add(halos)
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

  'chinese-checkers'() {
    const g = new Group(), s = 0.0335, R = 9.15 * s, H = 0.03, W = 2 * R
    // A hole is x, y, z with the sum 0; the star is all that lie in one of two large triangles.
    const holes = []
    for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (Math.max(x, z, -x - z) <= 4 || Math.min(x, z, -x - z) >= -4) holes.push([x, z])
    const spot = ([x, z], up = 0) => [(x + z / 2) * s, H + 0.0105 + up, z * Math.sqrt(0.75) * s]
    const enamel = once('enamel of the star', () => drawn(1024, 1024, (c) => {
      const k = 1024 / W, f = c.createRadialGradient(512, 512, 60, 512, 512, 520)
      f.addColorStop(0, '#3563dc'); f.addColorStop(1, '#1b2f8f')
      c.fillStyle = f; c.fillRect(0, 0, 1024, 1024)
      c.strokeStyle = '#8fb2ff3d'; c.lineWidth = 2.5
      for (const a of [0, PI / 3, -PI / 3]) for (let i = -8; i <= 8; i++) { const o = i * Math.sqrt(0.75) * s * k; c.save(); c.translate(512, 512); c.rotate(a); c.beginPath(); c.moveTo(-600, o); c.lineTo(600, o); c.stroke(); c.restore() }
      for (const h of holes) {
        const [x, , z] = spot(h), u = 512 + x * k, v = 512 + z * k, r = 0.0118 * k, cup = c.createRadialGradient(u, v - r * 0.5, 1, u, v, r)
        cup.addColorStop(0, '#3a2208'); cup.addColorStop(0.62, '#8a5a1c'); cup.addColorStop(0.72, '#ffe09a'); cup.addColorStop(1, '#c98f35')
        c.fillStyle = cup; c.beginPath(); c.arc(u, v, r, 0, 7); c.fill()
      }
    }))
    g.add(put(lying(star(R), H, 0.007), stuff('#d7a24e', 0.26, { metalness: 0.8, envMap: shine(), envMapIntensity: 1.5, emissive: '#4a2c0c', emissiveIntensity: 0.6 })))
    g.add(put(topped(lying(star(R - 0.02), 0.003, 0.0008), W, W), new MeshPhysicalMaterial({ map: enamel, roughness: 0.3, clearcoat: 0.8, envMap: shine() }), 0, H))
    // Six players, each with one marble on its way. They lie so that the red one can jump over five of them in a row.
    const tones = ['#ff4b62', '#ffc53d', '#3ecf74', '#38b6ff', '#a970ff', '#fff4e0'], left = [[-1, 5], [-3, 5], [-2, 5], [-4, 5], [-3, 6], [-1, 5]]
    const out = [[3, -4], [-1, 1], [-1, 2], [0, -1], [1, -3]], way = [[0, 2], [-2, 2], [0, 0], [0, -2], [2, -4], [4, -4]].map((h) => spot(h))
    const sixth = ([x, z], n) => (n ? sixth([-z, x + z], n - 1) : [x, z]) // turned by so many sixths
    const home = tones.flatMap((color, n) => holes.filter(([x, z]) => z > 4 && (x !== left[n][0] || z !== left[n][1])).map((h) => [...spot(sixth(h, n)), 0, 1, color]))
    const ball = once('marble', () => new SphereGeometry(0.0132, 24, 16)), glass = { clearcoat: 1, envMap: shine(), envMapIntensity: 1.3 }
    const jump = put(ball, stuff(tones[0], 0.12, glass))
    g.add(many(ball, stuff('#ffffff', 0.12, glass), [...home, ...out.map((h, i) => [...spot(h), 0, 1, tones[i + 1]])]), jump)
    return { root: g, update(t) {
      const k = Math.min(4.999, Math.max(0, (t % 4) - 0.8) / 0.36), f = Math.floor(t / 4) % 2 ? 5 - k : k, i = Math.min(4, Math.floor(f)), u = f - i, [a, b] = [way[i], way[i + 1]]
      jump.position.set(a[0] + (b[0] - a[0]) * u, a[1] + 0.045 * sin(PI * u), a[2] + (b[2] - a[2]) * u)
    } }
  },

  'nine-mens-morris'() {
    const g = new Group(), s = 0.062, w = 0.47, H = 0.036
    const slab = once('slab', () => drawn(1024, 1024, (c, W) => {
      c.fillStyle = '#e3c594'; c.fillRect(0, 0, W, W)
      for (let i = 0; i < 46; i++) { const x = (i * 397.7) % W, y = (i * 251.3) % W, r = 70 + ((i * 53) % 130), f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, i % 2 ? '#c4925f3a' : '#fff0cf42'); f.addColorStop(1, '#ffffff00'); c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2) }
      for (let i = 0; i < 2600; i++) { c.fillStyle = i % 3 ? '#7a552e26' : '#fff6e238'; const d = 2 + (i % 4); c.fillRect((i * 97.31) % W, (i * 57.97) % W, d, d) }
      const at = (n) => W / 2 + ((n - 3) * s * W) / w, line = (pts) => { c.beginPath(); pts.forEach(([x, y]) => c.lineTo(at(x), at(y))); c.stroke() }
      for (const [color, width] of [['#fff3d688', 23], ['#4c311a', 15]]) {
        c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'round'
        for (const o of [0, 1, 2]) line([[o, o], [6 - o, o], [6 - o, 6 - o], [o, 6 - o], [o, o], [6 - o, o]])
        for (const p of [[[3, 0], [3, 2]], [[3, 4], [3, 6]], [[0, 3], [2, 3]], [[4, 3], [6, 3]]]) line(p)
      }
      for (const o of [0, 1, 2]) for (const x of [o, 3, 6 - o]) for (const y of [o, 3, 6 - o]) if (x !== 3 || y !== 3) { c.beginPath(); c.arc(at(x), at(y), 17, 0, 7); c.fillStyle = '#ffcf5e'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#6b4313'; c.stroke() }
    }))
    g.add(put(plate(w, w, H, 0.012, 0.008), stuff('#c79f6d', 0.92)))
    g.add(put(topped(plate(w - 0.016, w - 0.016, 0.002, 0.008, 0.0006), w, w), new MeshStandardMaterial({ map: slab, roughness: 0.9 }), 0, H - 0.0005))
    const stone = once('morris stone', () => turned([[0, 0], [0.013, 0], [0.0205, 0.004], [0.0235, 0.0095], [0.0215, 0.0155], [0.0145, 0.0195], [0.006, 0.021], [0, 0.0212]], 32))
    const blue = stuff('#2c56d6', 0.22, { clearcoat: 1, envMap: shine() }), red = stuff('#ee5a26', 0.24, { clearcoat: 1, envMap: shine() })
    const spot = ([x, y]) => [(x - 3) * s, H + 0.0015, (y - 3) * s], beside = (list) => list.map(([x, z]) => [x, 0, z])
    const step = put(stone, blue)
    g.add(many(stone, blue, [...[[1, 5], [3, 5], [6, 6], [5, 1], [2, 3], [3, 0]].map(spot), ...beside([[0.275, 0.13], [0.28, 0.075]])]))
    g.add(many(stone, red, [...[[0, 0], [1, 1], [3, 1], [4, 2], [0, 6], [4, 4], [6, 0]].map(spot), ...beside([[-0.275, -0.12], [-0.282, -0.06]])]), step)
    // One stone closes the mill in the front row and opens it again.
    return { root: g, update(t) { const k = Math.min(1, Math.max(0, (t % 3) - 0.8) / 0.7), e = k * k * (3 - 2 * k); step.position.set(...spot([5, Math.floor(t / 3) % 2 ? 5 - 2 * e : 3 + 2 * e])) } }
  },

  // Linen on a board, two rollers that go round in their own wet paint.
  'wet-paint'() {
    const g = new Group(), w = 0.6, d = 0.4, high = 0.02, PX = 2000, inks = ['#f04e1a', '#2f1fc4']
    const loops = [[-0.112, 0.006, 0.128, 0.108, 0], [0.122, -0.004, 0.116, 0.112, 1.1]]
    const spot = ([x, z, rx, rz, p], a) => { const k = 1 + 0.06 * sin(a * 3 + p); return [x + cos(a) * rx * k, z + sin(a) * rz * k] }
    const [top, wet] = once('painted linen', () => {
      const layers = inks.map((ink, n) => {
        const c = document.createElement('canvas'), q = c.getContext('2d', PLAIN)
        c.width = w * PX; c.height = d * PX
        const way = (more, shift = 0) => { for (let i = 0; i < 260; i++) { const a = (i / 260) * PI * 2, [x, z] = spot(loops[n], a), r = 74 + 5 * sin(a * 9 + n) + 4 * sin(a * 23) + more; q.beginPath(); q.arc((x + w / 2) * PX, (z + d / 2) * PX + shift, r, 0, 7); q.fill() } }
        q.fillStyle = new Color(ink).multiplyScalar(0.5).getStyle(); way(4, 3)
        q.fillStyle = ink; way(0)
        for (const [x, z, r] of n ? [[0.262, 0.15, 16], [0.03, -0.165, 11], [0.24, 0.17, 8]] : [[-0.262, -0.15, 17], [-0.02, 0.168, 12], [-0.245, -0.172, 8]]) { q.beginPath(); q.arc((x + w / 2) * PX, (z + d / 2) * PX, r, 0, 7); q.fill() }
        q.globalCompositeOperation = 'source-atop'
        if (n) { q.fillStyle = '#7468f2'; for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) { q.beginPath(); q.arc(i * 44 + (j % 2) * 22, j * 22, 8, 0, 7); q.fill() } } else { q.strokeStyle = '#bd3411'; q.lineWidth = 13; for (let x = -c.height; x < c.width; x += 46) { q.beginPath(); q.moveTo(x, c.height); q.lineTo(x + c.height, 0); q.stroke() } }
        return c
      })
      const map = drawn(w * PX, d * PX, (q, W, H) => {
        q.fillStyle = '#d3c2a2'; q.fillRect(0, 0, W, H)
        q.globalAlpha = 0.12
        for (let i = 0; i < W; i += 4) { q.fillStyle = i % 8 ? '#fff' : '#6b573a'; q.fillRect(i, 0, 1.5, H) }
        for (let i = 0; i < H; i += 4) { q.fillStyle = i % 8 ? '#fff' : '#6b573a'; q.fillRect(0, i, W, 1.5) }
        q.globalAlpha = 1
        q.strokeStyle = '#e8bd55'; q.lineWidth = 26; q.strokeRect(24, 24, W - 48, H - 48)
        layers.forEach((c) => q.drawImage(c, 0, 0))
      })
      const shines = drawn(w * PX, d * PX, (q, W, H) => { // red: how much lacquer, green: how rough
        layers.forEach((c) => q.drawImage(c, 0, 0))
        q.globalCompositeOperation = 'source-in'; q.fillStyle = '#ff3800'; q.fillRect(0, 0, W, H)
        q.globalCompositeOperation = 'destination-over'; q.fillStyle = '#00f000'; q.fillRect(0, 0, W, H)
      })
      shines.colorSpace = ''
      return [map, shines]
    })
    g.add(put(plate(w + 0.05, d + 0.05, high, 0.02, 0.005), stuff('#9c6b40', 0.6)))
    g.add(put(topped(plate(w, d, 0.004, 0.006, 0.001), w, d), once('linen', () => new MeshPhysicalMaterial({ map: top, roughness: 1, roughnessMap: wet, clearcoat: 1, clearcoatMap: wet, clearcoatRoughness: 0.1, envMap: shine(), envMapIntensity: 0.28 })), 0, high))
    const on = high + 0.004, steel = stuff('#c3c8d0', 0.3, { metalness: 0.8, envMap: shine() })
    const rollers = loops.map((loop, n) => {
      const r = new Group(), ink = stuff(inks[n], 0.2, { clearcoat: 1, envMap: shine() }), bend = new CatmullRomCurve3([[0, 0.013, 0.048], [0, 0.013, 0.053], [-0.03, 0.02, 0.05], [-0.034, 0.024, 0.01], [-0.05, 0.04, 0], [-0.085, 0.075, 0]].map((p) => new Vector3(...p)))
      const sleeve = put(once('sleeve', () => new CylinderGeometry(0.0135, 0.0135, 0.078, 28).rotateX(PI / 2)), ink, 0, 0.0135)
      const grip = put(once('grip', () => new CylinderGeometry(0.0075, 0.006, 0.07, 16).rotateZ(PI / 4)), stuff('#e7b768', 0.45), -0.106, 0.096)
      r.add(sleeve, put(once('bow', () => new TubeGeometry(bend, 40, 0.0026, 8)), steel), grip)
      g.add(r)
      return { r, loop }
    })
    for (const n of [0, 1]) {
      const s = n ? 1 : -1, x = s * 0.255, z = n ? -0.15 : 0.15
      g.add(put(once('tin', () => new CylinderGeometry(0.027, 0.026, 0.05, 32)), steel, x, on + 0.025, z), put(once('band of the tin', () => new CylinderGeometry(0.0275, 0.0268, 0.022, 32)), stuff('#f3ecdf', 0.7), x, on + 0.027, z), put(once('paint in the tin', () => new CylinderGeometry(0.0245, 0.0245, 0.002, 32)), stuff(inks[n], 0.12, { clearcoat: 1, envMap: shine(), envMapIntensity: 0.28 }), x, on + 0.0502, z))
      g.add(put(once('drip', () => plate(0.011, 0.003, 0.034, 0.0012, 0.0008)), stuff(inks[n], 0.2, { clearcoat: 1, envMap: shine() }), x, on + 0.017, z + 0.0275))
    }
    const wood = drawn(256, 128, (q, W, H) => { q.fillStyle = '#efe9dd'; q.fillRect(0, 0, W, H); q.fillStyle = '#8f8790'; q.font = '800 84px Arial'; q.textAlign = 'center'; q.fillText('4', W / 2, 96) })
    g.add(put(topped(plate(0.092, 0.04, 0.032, 0.003, 0.0016), 0.092, 0.046), new MeshStandardMaterial({ map: wood, roughness: 0.75 }), -0.112, on, 0.006), put(plate(0.036, 0.09, 0.032, 0.003, 0.0016), stuff('#efe9dd', 0.75), 0.122, on, -0.004))
    return { root: g, update(t) {
      for (const { r, loop } of rollers) { const a = t * 0.75, [x, z] = spot(loop, a), [x2, z2] = spot(loop, a + 0.01); r.position.set(x, on, z); r.rotation.y = -Math.atan2(z2 - z, x2 - x) }
    } }
  },

  // A sandbox, three letter blocks and two tin tanks that circle them.
  'tin-tanks'() {
    const g = new Group(), w = 0.56, d = 0.4, high = 0.024, plank = 0.026, belts = 0.0325, size = 0.155, rx = 0.198, rz = 0.122
    // The way round, k from 0 to 1 at an even speed: where that is, and where it goes.
    const way = rounded(rx * 2, rz * 2, 0.1).getSpacedPoints(240)
    const spot = (k) => { const at = (((k % 1) + 1) % 1) * 240, i = Math.floor(at), p = way[i], q = way[i + 1]; return [p.x + (q.x - p.x) * (at - i), p.y + (q.y - p.y) * (at - i)] }
    const heading = (k) => { const [x, z] = spot(k - 0.02), [x2, z2] = spot(k + 0.02); return -Math.atan2(z2 - z, x2 - x) }
    const sand = once('sand', () => drawn(1120, 800, (q, W, H) => {
      q.fillStyle = '#e0cfa9'; q.fillRect(0, 0, W, H)
      for (let i = 0; i < 5200; i++) { const x = (i * 7919) % W, y = (i * 104729) % H; q.fillStyle = i % 2 ? '#fff6dc40' : '#8a6b3a30'; q.fillRect(x, y, 3, 3) }
      q.strokeStyle = '#b797602e'; q.lineWidth = 7
      for (let y = 10; y < H; y += 26) { q.beginPath(); for (let x = 0; x <= W; x += 20) q.lineTo(x, y + 6 * sin(x * 0.012 + y * 0.03)); q.stroke() }
      q.fillStyle = '#94743f8c'
      for (let i = 0; i < 220; i++) { const [x, z] = spot(i / 220); q.save(); q.translate((x / w + 0.5) * W, (z / d + 0.5) * H); q.rotate(-heading(i / 220)); for (const s of [-1, 1]) q.fillRect(-2, s * belts * 2000 - 10, 4, 20); q.restore() }
    }))
    g.add(put(topped(plate(w, d, high, 0.004, 0.001), w, d), stuff('#ffffff', 0.95, { map: sand })))
    const wood = stuff('#d9a866', 0.55), tall = 0.046, stripes = (n) => once(`stripes ${n}`, () => drawn(n * 32, 16, (q) => { for (let i = 0; i < n; i++) { q.fillStyle = i % 2 ? '#f3ead6' : '#c5392b'; q.fillRect(i * 32, 0, 32, 16) } }))
    for (const s of [-1, 1]) {
      g.add(put(plate(w + plank * 2, plank, tall, 0.004, 0.003), wood, 0, 0, s * (d + plank) / 2), put(plate(plank, d, tall, 0.004, 0.003), wood, s * (w + plank) / 2))
      g.add(put(new BoxGeometry(w, 0.012, 0.002), stuff('#ffffff', 0.6, { map: stripes(18) }), 0, tall - 0.01, s * (d / 2 - 0.001)), put(new BoxGeometry(0.002, 0.012, d), stuff('#ffffff', 0.6, { map: stripes(13) }), s * (w / 2 - 0.001), tall - 0.01))
    }
    const block = once('letter block', () => new BoxGeometry(0.066, 0.066, 0.066));
    [['T', '#c8564a'], ['I', '#4f8aa6'], ['N', '#d9a13c']].forEach(([letter, color], i) => {
      const map = once(`block ${letter}`, () => drawn(256, 256, (q) => { q.fillStyle = '#ecdcb8'; q.fillRect(0, 0, 256, 256); q.strokeStyle = q.fillStyle = color; q.lineWidth = 18; q.strokeRect(24, 24, 208, 208); q.font = '700 158px Georgia, serif'; q.textAlign = 'center'; q.fillText(letter, 128, 182) }))
      const b = put(block, stuff('#ffffff', 0.6, { map }), (i - 1) * 0.0685, high + 0.033)
      b.rotation.y = [0.05, -0.03, 0.04][i]
      g.add(b)
    })
    const shiny = { metalness: 0.4, envMap: shine(), envMapIntensity: 1.2 }, cream = stuff('#f4ead3', 0.35, shiny), dark = stuff('#2b2a2e', 0.8), brass = stuff('#d8a93f', 0.28, { ...shiny, metalness: 0.75 })
    const tank = (color, n) => {
      const all = new Group(), t = new Group(), tin = stuff(color, 0.28, shiny), add = (to, geo, m, x, y, z) => to.add(put(geo, m, x, y, z))
      for (const s of [-1, 1]) {
        add(all, once('belt', () => new ExtrudeGeometry(rounded(0.64, 0.23, 0.11), { depth: 0.14, bevelEnabled: false, curveSegments: 10 }).translate(0, 0.115, -0.07)), dark, 0, 0, s * 0.215)
        all.add(many(once('wheel', () => new CylinderGeometry(0.076, 0.076, 0.02, 22).rotateX(PI / 2)), cream, [-0.2, 0, 0.2].map((x) => [x, 0.115, s * 0.29])))
      }
      add(all, once('deck', () => plate(0.64, 0.57, 0.04, 0.03, 0.01)), tin, 0, 0.245); add(all, once('hull', () => plate(0.5, 0.42, 0.09, 0.06, 0.02)), tin, -0.02, 0.28)
      for (const s of [-1, 1]) { const lamp = put(once('lamp', () => new SphereGeometry(0.045, 14, 10)), stuff('#ffe9a0', 0.4, { emissive: '#ffd77a', emissiveIntensity: 0.8 }), 0.29, 0.31, s * 0.14), wing = put(once('wing of the key', () => new TorusGeometry(0.052, 0.018, 8, 20).rotateY(PI / 2)), brass, -0.37, 0.32, s * 0.055); all.add(lamp, wing) }
      add(all, once('stem of the key', () => new CylinderGeometry(0.016, 0.016, 0.12, 10).rotateZ(PI / 2)), brass, -0.31, 0.32)
      add(t, once('tower', () => turned([[0.2, 0], [0.175, 0.115], [0, 0.115]], 32)), tin, 0, 0); add(t, once('barrel', () => new CylinderGeometry(0.04, 0.046, 0.44, 18).rotateZ(PI / 2)), tin, 0.38, 0.06); add(t, once('muzzle', () => new CylinderGeometry(0.06, 0.055, 0.09, 20).rotateZ(PI / 2)), cream, 0.61, 0.06)
      const lid = once(`lid ${color}`, () => drawn(512, 32, (q) => { q.fillStyle = color; q.fillRect(0, 0, 512, 32); q.fillStyle = '#f4ead3'; for (let i = 0; i < n * 2; i++) q.fillRect((i / (n * 2)) * 512 + 100, 0, 34, 32) }))
      add(t, once('dome', () => new SphereGeometry(0.168, 40, 12, 0, PI * 2, 0, PI / 2).scale(1, 0.72, 1)), stuff('#ffffff', 0.28, { ...shiny, map: lid }), 0, 0.115); add(t, once('knob', () => new SphereGeometry(0.03, 12, 8)), brass, 0, 0.245)
      t.position.y = 0.36
      all.add(t)
      all.scale.setScalar(size)
      g.add(all)
      return { all, t }
    }
    const [a, b] = [tank('#e23b2e', 1), tank('#2470dc', 2)]
    g.add(many(once('marble', () => new SphereGeometry(0.0085, 18, 12)), stuff('#ffffff', 0.12, { clearcoat: 1, envMap: shine() }), [[-0.05, high + 0.0085, 0.062, 0, 1, '#7fd0ff'], [0.135, high + 0.0085, -0.03, 0, 1, '#fff3d6'], [-0.128, high + 0.0085, -0.012, 0, 1, '#ff9d7a']]))
    return { root: g, update(t) {
      [a, b].forEach(({ all, t: tower }, i) => { const k = t * 0.07 + i * 0.5, [x, z] = spot(k); all.position.set(x, high, z); all.rotation.y = heading(k); tower.rotation.y = 0.5 * sin(t * 0.9 + i * 2) })
    } }
  },

  // A loom that stands: woven cloth, grey wool at the foot, and a last piece that fits.
  'row-rush'() {
    const g = new Group(), s = 0.0315, tall = 12, w = 9 * s, h = tall * s, foot = 0.034
    const wood = stuff('#c58a4a', 0.4, { clearcoat: 0.5, envMap: shine() }), dark = stuff('#7a4722', 0.45, { clearcoat: 0.5, envMap: shine() })
    const warp = once('warp', () => drawn(576, 768, (q, W, H) => {
      q.fillStyle = '#2c1a22'; q.fillRect(0, 0, W, H)
      for (let i = 0; i < 54; i++) { q.fillStyle = i % 6 ? '#ffe2b41c' : '#ffe2b445'; q.fillRect((i / 54) * W, 0, 2.5, H) }
    }))
    g.add(put(new BoxGeometry(w, h, 0.004), stuff('#ffffff', 0.9, { map: warp }), 0, foot + h / 2, -0.007))
    for (const o of [-1, 1]) g.add(put(new BoxGeometry(0.022, h + 0.045, 0.03), wood, o * (w / 2 + 0.012), foot + h / 2 + 0.004), put(plate(0.034, 0.17, 0.026, 0.012, 0.006), dark, o * (w / 2 + 0.012)))
    const beam = once('beam', () => turned([[0, -0.178], [0.014, -0.178], [0.016, -0.17], [0.0115, -0.162], [0.0115, 0.162], [0.016, 0.17], [0.014, 0.178], [0, 0.178]], 24).rotateZ(PI / 2))
    g.add(put(beam, dark, 0, foot - 0.006, 0.004), put(beam, dark, 0, foot + h + 0.014, 0.004))
    const patch = once('patch', () => topped(plate(s * 0.985, s * 0.985, 0.0095, 0.004, 0.002), s, s).rotateX(PI / 2))
    const cloth = (n) => stuff('#ffffff', 0.85, { map: once(`cloth ${n}`, () => drawn(96, 96, (q) => {
      const { dye, second, on } = DYES[n] ?? { dye: '#9d938b', second: '#c3b9ae', on: [0, 1, 2, 3, 4, 5].map((y) => [0, 1, 2, 3, 4, 5].map((x) => +((x + y) % 3 === 0))) }
      q.fillStyle = dye; q.fillRect(0, 0, 96, 96)
      for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) { if (on[y][x]) { q.fillStyle = second; q.fillRect(x * 16, y * 16, 16.5, 16.5) } q.fillStyle = (x + y) % 2 ? '#ffffff21' : '#14040a29'; q.fillRect(x * 16, y * 16, 16, 7) }
    })) })
    // From the foot upwards, a letter for the dye of each piece: a gap is left for the one that falls.
    const rows = ['wwwwww.ww', 'eeedd.bbc', 'ebbdd.hbc', 'fbggg.hhc', 'fffg...hc'], tones = new Map(), at = (x, y) => [(x - 4) * s, foot + (y + 0.5) * s, -0.004]
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') tones.set(c, [...(tones.get(c) ?? []), at(x, y)]) }))
    for (const [c, spots] of tones) g.add(many(patch, cloth('abcdefghi'.indexOf(c)), spots))
    const last = many(patch, cloth(0), [0, 1, 2].map((y) => [0, y * s, 0]))
    g.add(last)
    return { root: g, update(t) {
      const k = t % 4.2, fall = Math.min(1, Math.max(0, k - 0.5) / 1.5), down = fall < 0.8 ? fall * 0.75 : 0.6 + (fall - 0.8) * 2, [x, low, z] = at(5, 1)
      last.position.set(x, low + (1 - down) * 8 * s, z)
      last.visible = k < 4
    } }
  },

  // Two roofs of an old town, an awning between them, washing, kites, and somebody who leaps across.
  'marigold-mile'() {
    const g = new Group(), cream = stuff('#f3e4c8', 0.8), brass = stuff('#c9a25c', 0.5), clay = stuff('#b9603a', 0.7), leaf = stuff('#4f7f3c', 0.8)
    const front = (coat, band, door, n) => once(`front ${coat} ${n}`, () => drawn(512, 300, (c, W, H) => {
      c.fillStyle = coat; c.fillRect(0, 0, W, H)
      for (let i = 0; i < 26; i++) { const x = (i * 197.3) % W, y = (i * 83.1) % H, r = 24 + ((i * 31) % 60), f = c.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, i % 2 ? '#ffffff2e' : '#5a2a1c22'); f.addColorStop(1, '#ffffff00'); c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2) }
      c.fillStyle = band; c.fillRect(0, H - 54, W, 54)
      const arch = (x, y, w, h, color) => { c.fillStyle = color; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w / 2, y - h + w / 2); c.arc(x, y - h + w / 2, w / 2, PI, 0); c.lineTo(x + w / 2, y); c.fill() }
      for (let i = 0; i < n; i++) {
        const x = (W * (i + 0.5)) / n, way = i === (n >> 1)
        arch(x, way ? H : H - 78, way ? 96 : 78, way ? 212 : 148, '#f6ead2')
        arch(x, way ? H : H - 86, way ? 72 : 56, way ? 196 : 128, way ? door : '#2b2036')
        if (way) { c.fillStyle = '#00000040'; c.fillRect(x - 2, H - 160, 4, 160); c.fillStyle = '#f2c25a'; for (const o of [-10, 10]) { c.beginPath(); c.arc(x + o, H - 78, 6, 0, 7); c.fill() } } else { c.fillStyle = i % 2 ? '#ffcf7a' : door; c.fillRect(x - 28, H - 86 - 60, 56, 60); c.fillStyle = '#2b2036'; for (let k = 0; k < 5; k++) c.fillRect(x - 28, H - 142 + k * 12, 56, 4) }
      }
    }))
    const house = (x, z, w, d, h, coat, band, door, floor, n, open = 0) => {
      const wall = stuff('#ffffff', 0.85, { map: front(coat, band, door, n) }), roof = stuff(floor, 0.8)
      g.add(put(new BoxGeometry(w, h, d), [wall, wall, roof, roof, wall, wall], x, 0.018 + h / 2, z))
      const y = 0.018 + h, rim = (rx, rz, rw, rd) => g.add(put(plate(rw, rd, 0.024, 0.002, 0.002), cream, rx, y - 0.004, rz))
      rim(x, z - d / 2, w + 0.012, 0.011); rim(x, z + d / 2, w + 0.012, 0.011)
      for (const o of [-1, 1]) if (o !== open) rim(x + (o * w) / 2, z, 0.011, d + 0.012)
      return y
    }
    g.add(put(plate(0.62, 0.42, 0.018, 0.05, 0.006), stuff('#5a3322', 0.4, { clearcoat: 0.6, envMap: shine() })), put(plate(0.585, 0.385, 0.004, 0.036, 0.0015), stuff('#d9bd90', 0.95), 0, 0.016))
    const left = house(-0.16, 0.045, 0.21, 0.2, 0.13, '#e07a5f', '#2d6f7c', '#1f6f86', '#a04c36', 3, 1), right = house(0.155, 0.045, 0.22, 0.2, 0.13, '#66b0a8', '#a8433f', '#8a3040', '#e6d3ae', 3, -1)
    const tall = house(-0.02, -0.125, 0.2, 0.1, 0.2, '#e9b14f', '#8a3a5c', '#335aa0', '#d9b98d', 3)
    house(-0.225, -0.125, 0.14, 0.1, 0.155, '#d0707f', '#5a3a6c', '#2c8a72', '#a9805e', 2); house(0.195, -0.125, 0.17, 0.1, 0.165, '#7d9ccb', '#f0dcc0', '#7a2f3c', '#c07048', 3)

    // the awning in between, a line with washing, a tank, flowers
    const stripes = once('awning', () => drawn(128, 8, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#fff4e0' : '#d23c3c'; c.fillRect(i * 16, 0, 16, 8) } }))
    const sail = once('sail', () => { const b = new BoxGeometry(0.108, 0.003, 0.16, 12, 1, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 0.022 * cos((p.getX(i) / 0.108) * PI)); b.computeVertexNormals(); return b })
    const across = stuff('#ffffff', 0.85, { map: stripes })
    g.add(put(sail, across, 0, 0.108, 0.045))
    const pole = (x, y, z, h, r = 0.0032) => put(new CylinderGeometry(r, r, h, 8).translate(0, h / 2, 0), brass, x, y, z)
    g.add(pole(0.095, right, -0.02, 0.082), pole(0.235, right, -0.02, 0.082), put(new CylinderGeometry(0.0008, 0.0008, 0.14, 4).rotateZ(PI / 2), cream, 0.165, right + 0.077, -0.02))
    const cloth = once('cloth', () => { const b = new BoxGeometry(0.036, 0.05, 0.0015, 8, 2, 1), p = b.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.003 * sin(p.getX(i) * 330)); b.computeVertexNormals(); return b })
    ;[['#e5387a', 0.122], ['#ffc53a', 0.165], ['#3b63c4', 0.208]].forEach(([color, x]) => g.add(put(cloth, stuff(color, 0.85), x, right + 0.051, -0.02)))
    const tank = once('tank', () => turned([[0, 0], [0.024, 0], [0.026, 0.004], [0.026, 0.03], [0.02, 0.038], [0.009, 0.041], [0.009, 0.045], [0, 0.046]], 24))
    g.add(put(tank, stuff('#20506b', 0.35), -0.225, left, -0.012), put(tank, stuff('#2b2f38', 0.35), 0.03, tall, -0.125))
    const pot = once('pot', () => turned([[0, 0], [0.008, 0], [0.012, 0.016], [0.0135, 0.017], [0.0135, 0.02], [0, 0.02]], 14)), ball = once('leaves', () => new SphereGeometry(0.012, 10, 8))
    const pots = [[-0.24, left, 0.115], [0.24, right, 0.115], [-0.05, 0.02, 0.17], [0.05, 0.02, 0.17]]
    g.add(many(pot, clay, pots), many(ball, leaf, pots.map(([x, y, z]) => [x, y + 0.026, z])), many(ball, stuff('#ffb52e', 0.7), pots.flatMap(([x, y, z]) => [[x - 0.007, y + 0.035, z + 0.006, 0, 0.5], [x + 0.008, y + 0.034, z + 0.004, 0, 0.45], [x, y + 0.037, z - 0.006, 0, 0.45]])))

    // two kites on bent wires
    const kite = (x, z, top, a, b, size, lean) => {
      const k = new Group(), shape = new Shape([[0, 0.62], [0.46, 0], [0, -0.62], [-0.46, 0]].map(([u, v]) => new Vector2(u * size, v * size))), half = new Shape([[0, 0.62], [0.46, 0], [0, -0.62]].map(([u, v]) => new Vector2(u * size, v * size)))
      k.add(put(new ExtrudeGeometry(shape, { depth: 0.0016, bevelEnabled: false }), stuff(a, 0.7)), put(new ExtrudeGeometry(half, { depth: 0.0026, bevelEnabled: false }).translate(0, 0, -0.0005), stuff(b, 0.7)))
      for (let i = 0; i < 3; i++) { const bow = put(ball, stuff([a, b, '#fff4e0'][i], 0.7), (i % 2 ? 0.006 : -0.006), -size * 0.62 - 0.014 - i * 0.016, 0); bow.scale.set(0.7, 0.4, 0.3); k.add(bow) }
      k.add(put(new CylinderGeometry(0.0007, 0.0007, 0.056, 4).translate(0, -size * 0.62 - 0.028, 0), stuff('#5a4a50', 0.5)))
      const wire = put(new TubeGeometry(new CatmullRomCurve3([new Vector3(x, top, z), new Vector3(x + lean * 0.3, top + 0.09, z), new Vector3(x + lean, top + 0.165, z + 0.004)]), 20, 0.0012, 6), stuff('#5a4a50', 0.5))
      k.position.set(x + lean, top + 0.165, z + 0.006)
      g.add(wire, k)
      return k
    }
    const kites = [kite(-0.235, -0.12, 0.17, '#e5387a', '#ffd23f', 0.082, 0.02), kite(0.2, -0.12, 0.18, '#1b9e8c', '#fff4e0', 0.07, 0.035)]

    // the one who runs: a peg with a scarf
    const who = new Group(), peg = once('peg', () => turned([[0, 0], [0.0165, 0], [0.0175, 0.005], [0.012, 0.022], [0.0095, 0.038], [0.0115, 0.043], [0, 0.044]], 24))
    const scarf = put(once('scarf', () => { const b = new BoxGeometry(0.036, 0.009, 0.0025, 10, 1, 1).translate(-0.024, 0, 0), p = b.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.004 * sin(p.getX(i) * 190)); b.computeVertexNormals(); return b }), stuff('#ffc53a', 0.7), 0, 0.04, 0)
    who.add(put(peg, stuff('#3d3fb0', 0.3, { clearcoat: 1, envMap: shine() })), put(once('peg head', () => new SphereGeometry(0.0155, 22, 16)), stuff('#e9b48a', 0.45), 0, 0.055, 0), put(once('peg hair', () => new SphereGeometry(0.0166, 22, 12, 0, PI * 2, 0, PI * 0.5).rotateZ(0.35)), stuff('#3a1f1a', 0.6), 0, 0.0565, 0), put(once('peg scarf', () => new TorusGeometry(0.0105, 0.0042, 8, 20).rotateX(PI / 2)), scarf.material, 0, 0.041, 0), scarf)
    who.scale.setScalar(1.25)
    g.add(who)
    return {
      root: g, update(t) {
        // There and back: a run-up, a leap over the awning, a short stop.
        const way = (t / 2.6) % 2, back = way > 1, k = Math.min(1, (back ? way - 1 : way) / 0.8), u = k * k * (3 - 2 * k), x = (back ? 1 - u * 2 : u * 2 - 1) * 0.17, over = Math.max(0, 1 - (x / 0.085) ** 2)
        who.position.set(x, left + 0.075 * over + (k < 1 && !over ? 0.004 * abs(sin(k * 26)) : 0), 0.075)
        who.rotation.set(0, back ? PI : 0, (back ? 1 : -1) * 0.22 * sin(Math.min(1, k) * PI))
        kites.forEach((o, i) => { o.rotation.set(0.1 * sin(t * 1.3 + i), 0.35 * sin(t * 0.9 + i * 2), (i ? -0.25 : 0.2) + 0.12 * sin(t * 1.7 + i)) })
      },
    }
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

const FLAT = new Set(['chess', 'reversi', 'checkers', 'chinese-checkers', 'nine-mens-morris']), STANDS = new Set(['connect-four', 'row-rush']) // looked at from nearer; upright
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
      const d = (FLAT.has(game) ? 1.55 : 1.95) / Math.min(1, aspect / 1.25), high = STANDS.has(game) ? 0.2 : game === 'thin-floor' || game === 'marigold-mile' ? 0.14 : 0.03
      camera.aspect = aspect
      camera.position.set(0, high + d * 0.46, d * 0.89)
      camera.lookAt(0, high, 0)
      camera.updateProjectionMatrix()
    },
    update(dt, now) { turn += dt * 0.35; thing.root.rotation.y = STANDS.has(game) ? sin(turn) * 0.6 : turn; if (dt) thing.update?.(now) },
    dispose() { thing.release(); floor.geometry.dispose(); floor.material.dispose(); sun.shadow.map?.dispose() },
  }
}

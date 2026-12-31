// The town on a day of kites: the roofs one runs over, the houses all around, the sky.
// It follows from the course alone, so everybody in a match runs through the same one.
//
//   const town = makeTown(course, { seed, length, fine })     fine: 0 to 3, how much there is of everything
//   town.group    town.update(time, dt, x, z, back)    x, z: where the camera is, back: it looks back, who: whom it follows
//   town.land(x, z, how)     somebody falls into an awning
//   town.AIR                 the colour of the haze
import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, LineBasicMaterial, LineSegments,
  Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, SphereGeometry, Vector3,
} from 'three'
import { HIGH, LOW, WALL } from '../../shared/games/marigold-mile.js'
import { BRICK, GLOW, LANE, LATTICE, LIME, METAL, OXIDE, PAINT, PAVED, SCREED, TILES, dice, makeGrain, makePile, makeSolid, makeStock, makeWalls } from './mason'
import { CHALK, cell, chalkPicture, clothPicture, kitePicture, skylinePicture } from './prints'
import makeCloths, { makeClothStuff } from './cloths'
import makeThings, { makeShapes } from './things'

export const AIR = '#f3c39c'
const WIDE = 3.76, CHUNK = 48, BEHIND = 18, AFTER = 30, DEEP = -12, SEEN = [130, 170, 230, 270] // metres one sees
const COATS = ['#e2866f', '#e5ad58', '#efd6b4', '#6fb0aa', '#7d9ccb', '#d0707f', '#f1e6d2', '#c9764f', '#a9b98a', '#e3a08a']
const FLOORS = [[OXIDE, '#a04c36'], [TILES, '#e6d3ae'], [PAVED, '#c07048'], [SCREED, '#d9b98d'], [SCREED, '#9fb8bd'], [OXIDE, '#8d4440'], [TILES, '#dfb9a0'], [PAVED, '#a9805e']]

export default function makeTown(course, { seed, length, fine = 3 }) {
  const group = new Group(), r = dice(seed), one = (list) => list[Math.floor(r() * list.length)], near = (k) => (r() - 0.5) * k
  const grain = makeGrain(), stock = makeStock(makeShapes()), cloth = makeClothStuff(clothPicture()), piles = new Map(), hangs = new Map()
  const at = (map, make) => (z) => { const k = Math.floor(-z / CHUNK); if (!map.has(k)) map.set(k, make()); return map.get(k) }
  const pileAt = at(piles, () => makePile(stock, fine > 1)), clothAt = at(hangs, makeCloths)
  const kits = new Map(), kit = (z) => { const k = Math.floor(-z / CHUNK); if (!kits.has(k)) kits.set(k, makeThings(pileAt(z), clothAt(z), r)); return kits.get(k) }
  
  const gaps = course.rows.filter((row) => row.gap), end = length + AFTER
  const roofs = [-BEHIND, ...gaps.flatMap((g) => [g.d, g.end]), end].reduce((all, d, i, list) => (i % 2 ? all : [...all, [d, list[i + 1]]]), [])

  // ── houses: one box each, the windows are the material's ──
  const houses = [], house = (x, z, w, d, top, color) => houses.push({ x, z, w, d, top, color, seed: Math.floor(r() * 4096) / 4096 })
  const bulbs = [], decals = [], strings = []
  const decal = (n, x, z, w, d, turn = 0, span = 1) => decals.push({ n, x, z, w, d, turn, span })

  roofs.forEach(([from, to], i) => {
    const coat = one(COATS), trim = one(['#f3e4c8', '#f0d9b4', '#f6ecd9']), long = to - from
    house(0, -(from + to) / 2, WIDE * 2 - 0.1, long, -0.06, coat)
    // The floor changes on the way: a roof is as long as three houses.
    const parts = Math.max(1, Math.round(long / (13 + r() * 5)))
    let floor = Math.floor(r() * FLOORS.length)
    for (let k = 0; k < parts; k++) {
      const a = from + (long * k) / parts, b = from + (long * (k + 1)) / parts
      floor = (floor + 1 + Math.floor(r() * (FLOORS.length - 2))) % FLOORS.length
      for (let d = a; d < b - 0.01;) { const e = Math.min(b, (Math.floor(d / CHUNK + 1e-6) + 1) * CHUNK); pileAt(-(d + e) / 2).box(0, -0.3, -(d + e) / 2, WIDE * 2, 0.3, e - d, FLOORS[floor][1], FLOORS[floor][0]); d = e }
      if (k) pileAt(-a).box(0, -0.05, -a, WIDE * 2 - 0.5, 0.062, 0.2, trim, LIME, { soft: 0.02 })
    }
    // The brink: a pale coping with a red band before it.
    for (const [d, o] of [[from, 1], [to, -1]]) if (d > -BEHIND && d < end) {
      const p = pileAt(-d)
      p.box(0, -0.16, -(d + o * 0.13), WIDE * 2 + 0.16, 0.185, 0.36, '#f4e7ce', LIME, { soft: 0.025 })
      p.box(0, 0.0, -(d + o * 0.42), WIDE * 2 - 0.5, 0.008, 0.15, '#c23a2c', PAINT)
    }
    // Low walls at the sides: piers, and between them plain lime or a lattice of stars.
    for (const o of [-1, 1]) {
      const style = r(), x = o * (WIDE - 0.08), step = 2.4
      for (let d = from + 0.2; d < to - 0.3; d += step) {
        const e = Math.min(to - 0.2, d + step), z = -(d + e) / 2, p = pileAt(z), lattice = style < 0.45 || (style < 0.75 && Math.floor(d / step) % 3 === 0)
        p.box(x, 0, z, 0.15, 0.56, e - d, lattice ? trim : coat, lattice ? LATTICE : LIME)
        p.box(x, 0, -d, 0.25, 0.72, 0.25, coat, LIME); p.box(x, 0.72, -d, 0.32, 0.06, 0.32, trim, LIME, { soft: 0.015 })
        if (r() < 0.2 && fine) kit(-d).pot(x, 0.78, -d, 0.85)
      }
      for (let d = from + 0.08; d < to - 0.09;) { const e = Math.min(to - 0.08, (Math.floor(d / CHUNK + 1e-6) + 1) * CHUNK); pileAt(-(d + e) / 2).box(x, 0.56, -(d + e) / 2, 0.26, 0.075, e - d, trim, LIME, { soft: 0.018 }); d = e }
      // Poles with a chain of lamps between them.
      if (r() < 0.62) {
        const n = Math.max(1, Math.round((long - 2) / 8)), gap = (long - 1.2) / n
        for (let k = 0; k <= n; k++) kit(-(from + 0.6 + k * gap)).pole(x, 0.5, -(from + 0.6 + k * gap), 2.5)
        for (let k = 0; k < n; k++) { const m = Math.round(gap / 0.85); for (let j = 1; j < m; j++) { const u = j / m; const spot = [x, 2.92 - 0.62 * 4 * u * (1 - u), -(from + 0.6 + (k + u) * gap)]; bulbs.push(spot); stock.add('ball', [...spot, 0, 0.05], '#ffdf9a', GLOW) } }
      }
    }
    // Paper flags across, high above everybody.
    if (long > 16 && i) {
      const d = from + long * (0.35 + 0.3 * r()), z = -d, high = 5.5, c = clothAt(z), n = 17
      for (const o of [-1, 1]) kit(z).pole(o * (WIDE - 0.08), 0.5, z, high - 0.4, 0.045)
      const y = (u) => high - 0.8 * 4 * u * (1 - u), px = (u) => (u * 2 - 1) * (WIDE - 0.08)
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; c.flag([[px(u) - 0.19, y(u - 0.2 / n), z], [px(u) + 0.19, y(u + 0.2 / n), z], [px(u), y(u) - 0.46, z]], [2, 3, 4, 1, 6][k % 5], k); strings.push(px(k / n), y(k / n), z, px((k + 1) / n), y((k + 1) / n), z) }
    }
    // Life at the edges, out of everybody's way.
    for (let d = from + 2 + r() * 3; d < to - 2; d += 3.5 + r() * 5) {
      const o = r() < 0.5 ? -1 : 1, x = o * (3.3 + r() * 0.08), z = -d, k = kit(z), what = r()
      if (what < 0.5) { k.pot(x, 0, z, 1 + r() * 0.35); if (r() < 0.6) k.pot(x + near(0.1), 0, z - 0.42, 0.8 + r() * 0.3) } else if (what < 0.62) { const p = pileAt(z), ink = one(['#2b7fb8', '#d8412f', '#e8b53a']); p.add('pot', [x, 0, z, 0, 1.2], ink, PAINT) } else if (what < 0.8) { for (let b = 0; b < 3; b++) k.bird(o * (WIDE - 0.08) + near(0.04), 0.635, z - b * 0.34, near(2) + (o > 0 ? 1.2 : -1.2)) } else decal(one([CHALK.hop, CHALK.kite, CHALK.sun]), near(4), z, 1.25, 1.25, near(0.5))
    }
  })

  // ── what is in the way ──
  course.rows.forEach((row) => {
    if (row.gap) {
      const z = -(row.d + row.end) / 2, wide = row.end - row.d, c = clothAt(z), p = pileAt(z)
      for (const lane of [-1, 0, 1]) c.awning(lane * 2.5, -0.98, z, 2.38, wide - 0.1, lane ? 5 : 3)
      for (const o of [-1, 1]) p.box(0, -1.03, z + o * (wide / 2 - 0.05), WIDE * 2, 0.07, 0.07, '#7a4a2c', PAINT)
      return
    }
    const z = -row.d, k = kit(z), x = (lane) => (lane - 1) * LANE
    let run = []
    row.lanes.forEach((what, lane) => {
      if (what === LOW) k.low(x(lane), z); else if (what === WALL) k.wall(x(lane), z)
      if (what === HIGH) run.push(x(lane))
      if (run.length && (what !== HIGH || lane === 2)) { k.high(run, z); run = [] }
    })
  })
  course.gusts.forEach((g) => decal(CHALK.on, (g.lane - 1) * LANE, -g.d - 0.2, 1.15, 1.7))

  // ── the start and the end ──
  decal(CHALK.start, 0, -2.6, 4.4, 2.2, 0, 2)
  pileAt(-0.6).box(0, 0.001, -0.62, WIDE * 2 - 0.7, 0.005, 0.1, '#f7f2e6', PAINT)
  {
    const z = -length, p = pileAt(z - 1), k = kit(z - 1), c = clothAt(z - 1), high = 4.3
    for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) p.box(-3.45 + i * 0.3, 0.001, z - j * 0.3, 0.3, 0.006, 0.3, (i + j) % 2 ? '#f7f2e6' : '#c2264f', PAINT)
    decal(CHALK.end, 0, z - 3.4, 4.6, 2.3, 0, 2)
    for (const o of [-1, 1]) {
      k.pole(o * 3.42, 0, z, high, 0.07); k.pole(o * 3.42, 0, z - 0.5, high, 0.07)
      for (let i = 0; i < 15; i++) p.add('ball', [o * 3.42 + 0.1 * Math.cos(i * 1.7), 0.35 + i * 0.27, z - 0.1 + 0.1 * Math.sin(i * 1.7), i, 0.115, 0.1], i % 3 ? '#f7921e' : '#ffcf45', 5)
      k.pot(o * 2.95, 0, z - 0.2, 1.5, 0.1); k.pot(o * 3.3, 0, z - 0.95, 1.3, 0.1)
      c.sheet(o * 2.7, high - 0.12, z + 0.02, 1.35, 1.25, 2, { folds: 3, phase: o + 4 })
    }
    p.box(0, high - 0.1, z - 0.02, 7.3, 0.12, 0.12, '#c9a25c', PAINT, { soft: 0.03 }); p.box(0, high - 0.1, z - 0.5, 7.3, 0.12, 0.12, '#c9a25c', PAINT, { soft: 0.03 })
    // Marigolds in three bows, balls close together.
    for (let bow = 0; bow < 3; bow++) for (let i = 0; i <= 18; i++) { const u = i / 18, x = -2.05 + (bow + u) * 1.366, y = high - 0.22 - 0.62 * 4 * u * (1 - u); p.add('ball', [x, y, z + 0.06, i, 0.092, 0.085], (i >> 1) % 2 ? '#f7921e' : '#ffc53a', 5) }
    for (let i = 0; i < 6; i++) { const x = -2.05 + i * 0.82; for (let j = 0; j < 4; j++) p.add('ball', [x, high - 0.3 - j * 0.14, z - 0.42, j, 0.07], j % 2 ? '#fff3dc' : '#e2466a', 5) }
    for (let d = length + 4; d < end - 2; d += 4) for (const o of [-1, 1]) k.pot(o * 3.25, 0, -d, 1.4, 0.1)
    p.box(0, 0, -(end - 0.4), WIDE * 2, 1.0, 0.3, '#e5ad58', LIME, { soft: 0.02 }); p.box(0, 1.0, -(end - 0.4), WIDE * 2 + 0.1, 0.09, 0.42, '#f3e4c8', LIME, { soft: 0.02 })
  }

  // ── the town around: on both sides, in rows that end where the alleys cross ──
  const clutter = (x, z, w, d, top, row) => {
    const p = pileAt(z), trim = one(['#f0dfc2', '#e8cfa6', '#f6ecd9']), h = 0.55
    for (const o of [-1, 1]) { p.box(x + o * (w / 2 - 0.09), top - 0.02, z, 0.18, h, d, trim, LIME); p.box(x, top - 0.02, z + o * (d / 2 - 0.09), w - 0.36, h, 0.18, trim, LIME) }
    if (row > 2 && r() < 0.5) return
    if (r() < 0.55) { const hx = x + near(w - 3), hz = z + near(d - 3.4), tall = 2 + r() * 0.5; p.box(hx, top, hz, 2, tall, 2.4, one(COATS), LIME, { soft: row < 2 ? 0.03 : 0 }); p.box(hx, top + tall, hz, 2.3, 0.1, 2.7, trim, LIME); p.box(hx, top, hz + 1.2, 0.8, 1.55, 0.06, '#2d5a66', PAINT) }
    if (r() < 0.55) { const tx = x + near(w - 2.2), tz = z + near(d - 2.2); p.box(tx, top, tz, 1.5, 0.7, 1.5, '#b5613f', row < 2 ? BRICK : LIME); if (row < 2) p.add('tank', [tx, top + 0.7, tz, 0, 0.95], one(['#20506b', '#2b2f38', '#1f6a62', '#e2d8c4']), METAL); else p.box(tx, top + 0.7, tz, 1.2, 1.3, 1.2, '#2b3f4e', METAL, { soft: 0.2 }) }
    if (row < 2 && r() < 0.4 && fine > 1) {
      const c = clothAt(z), k = kit(z), n = 3 + Math.floor(r() * 3), along = r() < 0.6 && w > 5, cx = x + near(w - 5), cz = z + near(Math.max(0, d - 5)), long = Math.min(n * 0.95 + 0.4, (along ? w : d) - 1)
      for (const o of [-1, 1]) k.pole(cx + (along ? (o * long) / 2 : 0), top, cz + (along ? 0 : (o * long) / 2), 2.2)
      for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * (long - 0.2); c.sheet(cx + (along ? o : 0), top + 2.1, cz + (along ? 0 : o), 0.8, 0.9 + r() * 0.35, Math.floor(r() * 8), { turn: along ? 0 : Math.PI / 2, phase: r() * 20 }) }
    }
    if (row < 2) for (let i = 0; i < 3; i++) if (r() < 0.5) kit(z).pot(x + near(w - 1), top, z + near(d - 1), 1.1)
    if (r() < 0.5) { const k = kit(z), ax = x + near(w - 1), az = z + near(d - 1); k.rod(ax, top, az, 0.02, 2.6, '#5a5560'); for (const [y, l] of [[2.5, 1.1], [2.2, 0.8]]) p.box(ax, top + y, az, l, 0.025, 0.025, '#5a5560') }
  }
  const rows = fine > 1 ? 5 : 3
  for (const o of [-1, 1]) {
    let edges = [-BEHIND - 26, ...roofs.flat().slice(1, -1), end + 100]
    for (let row = 0, x = WIDE + 0.95; row < rows; row++) {
      const wide = 6 + r() * 3 + row * 1.2
      for (let i = 0; i < edges.length; i += 2) {
        const from = edges[i], to = edges[i + 1]
        for (let d = from; d < to - 1;) {
          let e = d + 7 + r() * 6
          if (to - e < 5) e = to
          const w = wide - r() * 1.6, dice2 = r(), top = row === 0 ? (dice2 < 0.2 ? 1.5 + r() * 1.5 : -0.7 - r() * 3) : dice2 < 0.25 ? 2 + r() * (1.5 + row) : -4 + r() * 5
          const zz = -(d + e) / 2, cx = o * (x + w / 2)
          house(cx, zz, w, e - d - 0.05, top, one(COATS))
          clutter(cx, zz, w, e - d, top, row)
          d = e
        }
      }
      x += wide + (row % 2 ? 1.4 : 0.15)
      edges = [-BEHIND - 26 + near(6), end + 100]
    }
  }
  for (let x = -26; x < 26; x += 8.5) for (let k = 0; k < 7; k++) if (Math.abs(x) < 14 || k > 2) { const top = -1.6 - r() * 3 + (Math.abs(x) > 14 ? 3 : 0), z = -(end + 8 + k * 11); house(x + near(2), z, 8, 9.5, top, one(COATS)); clutter(x, z, 8, 9.5, top, 3) }

  // ── the meshes ──
  const reach = SEEN[fine], solid = makeSolid(grain), parts = []
  for (const [map, material] of [[piles, solid], [hangs, cloth.material]]) for (const [k, p] of map) { const m = p.mesh(material); if (m) { if (material !== solid) m.renderOrder = -1 - k * 0.01; group.add(m); parts.push([m, (k + 0.5) * CHUNK]) } }
  stock.build(makeSolid(grain, true), group)
  const m4 = new Matrix4(), q = new Quaternion(), pos = new Vector3(), big = new Vector3(), ink = new Color(), Y = new Vector3(0, 1, 0)
  {
    const g = new BoxGeometry(1, 1, 1).translate(0, -0.5, 0), mesh = new InstancedMesh(g, makeWalls(grain), houses.length), seeds = new Float32Array(houses.length)
    houses.forEach((h, i) => { mesh.setMatrixAt(i, m4.compose(pos.set(h.x, h.top, h.z), q.identity(), big.set(h.w, h.top - DEEP, h.d))); mesh.setColorAt(i, ink.set(h.color)); seeds[i] = h.seed })
    g.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 1))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    group.add(mesh)
  }
  bulbs.forEach(([x, y, z], i) => { if (i && Math.abs(bulbs[i - 1][2] - z) < 1.3 && bulbs[i - 1][0] === x) strings.push(...bulbs[i - 1], x, y + 0.03, z) })
  const lines = (list, color, opacity) => { const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(list), 3)); const l = new LineSegments(g, new LineBasicMaterial({ color, transparent: true, opacity })); l.frustumCulled = false; group.add(l); return l }
  lines(strings, '#4a3340', 0.8)
  {
    const g = new BufferGeometry(), P = [], U = [], N = []
    decals.forEach(({ n, x, z, w, d, turn, span }) => {
      const [u, v, uw, vh] = cell(n, 4, 2), c = Math.cos(turn), s = Math.sin(turn)
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const X = (a - 0.5) * w, Z = (0.5 - b) * d; P.push(x + X * c + Z * s, 0.004, z - X * s + Z * c); U.push(u + a * uw * span, v + b * vh); N.push(0, 1, 0) }
    })
    for (const [name, list, n] of [['position', P, 3], ['uv', U, 2], ['normal', N, 3]]) g.setAttribute(name, new BufferAttribute(new Float32Array(list), n))
    const mesh = new Mesh(g, new MeshStandardMaterial({ map: chalkPicture(), transparent: true, opacity: 1, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.renderOrder = 1
    group.add(mesh)
  }

  // ── the sky, and what flies in it ──
  const sky = new Group(), skyStuff = new ShaderMaterial({
    side: 1, depthWrite: false, fog: false, uniforms: { uGrain: { value: grain }, uTime: { value: 0 }, uAir: { value: new Color(AIR) } },
    vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vWay; uniform sampler2D uGrain; uniform float uTime; uniform vec3 uAir;
      void main() { vec3 d = normalize(vWay); float h = max(d.y, 0.0);
        vec3 c = mix(uAir * 1.06, vec3(0.90, 0.50, 0.36), smoothstep(0.0, 0.08, h)); c = mix(c, vec3(0.52, 0.42, 0.54), smoothstep(0.06, 0.17, h)); c = mix(c, vec3(0.12, 0.27, 0.50), smoothstep(0.13, 0.42, h));
        float sun = max(dot(d, normalize(vec3(-0.62, 0.16, -0.78))), 0.0); c += vec3(1.0, 0.58, 0.24) * (0.45 * pow(sun, 7.0) + 0.5 * pow(sun, 60.0));
        vec2 p = d.xz / (d.y + 0.16) * 0.055 + uTime * 0.0005; float a = texture2D(uGrain, p).r * 0.62 + texture2D(uGrain, p * 2.7 + 0.2).r * 0.28 + texture2D(uGrain, p * 7.0).r * 0.10;
        float cloud = smoothstep(0.50, 0.66, a) * smoothstep(0.03, 0.16, h), low = smoothstep(0.50, 0.72, texture2D(uGrain, p + vec2(0.012, 0.016)).r);
        c = mix(c, mix(vec3(1.0, 0.80, 0.60), vec3(0.80, 0.50, 0.50), low), cloud * 0.78);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const dome = new Mesh(new SphereGeometry(420, 32, 18), skyStuff)
  dome.renderOrder = -3
  dome.frustumCulled = false
  const far = new Mesh(new CylinderGeometry(380, 380, 96, 40, 1, true, Math.PI * 0.62, Math.PI * 0.76), new MeshBasicMaterial({ map: skylinePicture(), transparent: true, side: 1, fog: false, depthWrite: false }))
  far.material.map.repeat.x = -1
  far.material.map.wrapS = 1000
  far.position.y = 32
  far.renderOrder = -2
  far.frustumCulled = false
  sky.add(dome, far)
  group.add(sky)

  const flying = fine > 1 ? 74 : 40, kites = new InstancedMesh(new PlaneGeometry(1, 1).rotateZ(Math.PI / 4), new MeshBasicMaterial({ map: kitePicture(), side: DoubleSide }), flying)
  {
    const cells = new Float32Array(flying * 3), lies = []
    for (let i = 0; i < flying; i++) {
      const o = i % 2 ? 1 : -1, d = -20 + ((i + r()) / flying) * (length + 190), x = o * (5 + r() ** 1.5 * 46), y = 7 + r() * 17 + Math.abs(x) * 0.12, s = 1.1 + r() * 1.5
      kites.setMatrixAt(i, m4.compose(pos.set(x, y, -d), q.setFromAxisAngle(Y, near(1.1)), big.setScalar(s)))
      const [u, v] = cell(Math.floor(r() * 8), 4, 2)
      cells.set([u, v, r() * 60], i * 3)
      if (i % 3 === 0) { const X = x + near(20), Z = -d + 6 + r() * 22; for (let k = 0; k < 8; k++) for (const j of [k, k + 1]) { const t = j / 8; lies.push(x + (X - x) * t, y + (-1 - y) * t - 3.2 * Math.sin(t * Math.PI), -d + (Z + d) * t) } }
    }
    kites.geometry.setAttribute('aCell', new InstancedBufferAttribute(cells, 3))
    kites.frustumCulled = false
    lines(lies, '#fff6e2', 0.42)
  }
  const wind = { value: 0 }
  kites.material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aCell; uniform float uTime;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = aCell.xy + uv * vec2(0.244, 0.488);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { float t = uTime * (0.7 + 0.3 * fract(aCell.z)) + aCell.z, a = 0.42 * sin(t) + 0.12 * sin(t * 3.7); transformed.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * transformed.xy;
          transformed.z += 0.16 * transformed.x * transformed.x; transformed.xy += vec2(0.9 * sin(t * 0.8), 0.5 * sin(t * 1.3 + 1.0)); }`)
  }
  kites.material.customProgramCacheKey = () => 'marigold kites'
  group.add(kites)

  let since = 9
  return {
    group,
    land(x, z, how = 1) { cloth.uniforms.uHit.value.set(x, z, 0, how); since = 0 },
    seen: reach,
    update(time, dt, x, z, back, who) {
      cloth.uniforms.uWho.value.set(who.X, back ? 99 : who.Z)
      stock.update(z, back)
      for (const [m, d] of parts) m.visible = Math.abs(-z - d) < reach + CHUNK / 2
      since += dt
      cloth.uniforms.uTime.value = wind.value = skyStuff.uniforms.uTime.value = time
      cloth.uniforms.uHit.value.z = since
      sky.position.set(x, 0, z)
    },
    dispose() { grain.dispose() },
  }
}

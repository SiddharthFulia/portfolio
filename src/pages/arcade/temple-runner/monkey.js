// The monkey that lives in the ruins: golden mane, blue face, long tail. One
// body on a skeleton, so it bends like one and is drawn in one go. It stands on
// y = 0 and runs towards -z.
//
//   const m = makeMonkey()
//   m.root                     where the game puts it
//   m.update(dt, { move, speed, reach, look })
//   move    run | leap | sit | stand | peer | tumble | hold       every change is blended
//   reach   0..1 how far it stretches an arm for the runner
import { Bone, BufferAttribute, BufferGeometry, Color, ConeGeometry, Group, MeshLambertMaterial, Skeleton, SkinnedMesh, SphereGeometry, Vector3 } from 'three'
import { dice } from './forge.js'

const FUR = '#6b3a22', DARK = '#3c2119', GOLD = '#f0992e', PALE = '#ffd27a', FACE = '#7fb6d9', SKIN = '#38507a'
// name: [parent, x, y, z] of the joints while it stands on four feet
const JOINTS = {
  hips: [null, 0, 0.82, 0.42], spine: ['hips', 0, 0.9, 0.06], chest: ['spine', 0, 0.96, -0.3], head: ['chest', 0, 1.14, -0.62],
  armL: ['chest', -0.25, 0.92, -0.36], foreL: ['armL', -0.29, 0.48, -0.33], handL: ['foreL', -0.28, 0.07, -0.38],
  armR: ['chest', 0.25, 0.92, -0.36], foreR: ['armR', 0.29, 0.48, -0.33], handR: ['foreR', 0.28, 0.07, -0.38],
  legL: ['hips', -0.19, 0.76, 0.46], shinL: ['legL', -0.24, 0.42, 0.28], footL: ['shinL', -0.23, 0.07, 0.48],
  legR: ['hips', 0.19, 0.76, 0.46], shinR: ['legR', 0.24, 0.42, 0.28], footR: ['shinR', 0.23, 0.07, 0.48],
  tail0: ['hips', 0, 0.9, 0.66], tail1: ['tail0', 0, 1.02, 0.94], tail2: ['tail1', 0, 1.2, 1.2], tail3: ['tail2', 0, 1.42, 1.4], tail4: ['tail3', 0, 1.66, 1.52],
}
const NAMES = Object.keys(JOINTS), id = (n) => NAMES.indexOf(n)
const at = (n) => new Vector3(...JOINTS[n].slice(1))

function body() {
  const pos = [], nor = [], col = [], glow = [], si = [], sw = [], index = [], rnd = dice(8)
  const tone = new Color(), v = new Vector3()
  const push = (x, y, z, n, color, k, bones, shine = 0) => {
    pos.push(x, y, z); nor.push(n.x, n.y, n.z)
    tone.set(color)
    col.push(tone.r * k, tone.g * k, tone.b * k)
    glow.push(shine)
    const [a, b = a, t = 0] = bones
    si.push(id(a), id(b), 0, 0); sw.push(1 - t, t, 0, 0)
  }
  // a tube through points [{ p, r, flat, bones, color }]
  const tube = (rings, sides = 10) => {
    const first = pos.length / 3, dir = new Vector3(), u = new Vector3(), w = new Vector3()
    rings.forEach((ring, i) => {
      const after = rings[Math.min(i + 1, rings.length - 1)], before = rings[Math.max(i - 1, 0)]
      dir.copy(after.p).sub(before.p)
      const slope = (after.r - before.r) / dir.length() // round ends look backwards, not sideways
      dir.normalize()
      u.set(1, 0, 0).addScaledVector(dir, -dir.x).normalize()
      w.crossVectors(dir, u)
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2, r = ring.r, c = Math.cos(a), s = Math.sin(a)
        const n = new Vector3().addScaledVector(u, c).addScaledVector(w, s * (ring.flat ?? 1)).normalize().addScaledVector(dir, -slope).normalize()
        v.copy(ring.p).addScaledVector(u, c * r).addScaledVector(w, s * r * (ring.flat ?? 1))
        const up = n.y * 0.5 + 0.5
        push(v.x, v.y, v.z, n, up < 0.32 && ring.belly ? ring.belly : ring.color, 0.62 + 0.38 * up, ring.bones)
        if (i && k) { const q = first + i * (sides + 1) + k, o = q - sides - 1; index.push(o - 1, o, q, o - 1, q, q - 1) }
      }
    })
  }
  const lump = (geometry, bone, p, size, color, { shine = 0, rot = [0, 0, 0], low = 0.68 } = {}) => {
    const first = pos.length / 3
    geometry.scale(...size); geometry.rotateX(rot[0]); geometry.rotateY(rot[1]); geometry.rotateZ(rot[2])
    const g = geometry, n = new Vector3()
    for (let i = 0; i < g.attributes.position.count; i++) {
      v.fromBufferAttribute(g.attributes.position, i); n.fromBufferAttribute(g.attributes.normal, i)
      push(v.x + p[0], v.y + p[1], v.z + p[2], n, color, low + (1 - low) * (n.y * 0.5 + 0.5), [bone], shine)
    }
    for (let i = 0; i < g.index.count; i++) index.push(first + g.index.getX(i))
    geometry.dispose()
  }
  const P = (x, y, z) => new Vector3(x, y, z)
  tube([
    { p: P(0, 0.86, 0.72), r: 0.05, bones: ['hips'] }, { p: P(0, 0.85, 0.64), r: 0.2, bones: ['hips'] }, { p: P(0, 0.85, 0.44), r: 0.27, bones: ['hips'] },
    { p: P(0, 0.88, 0.2), r: 0.25, bones: ['hips', 'spine', 0.5] }, { p: P(0, 0.9, 0), r: 0.26, bones: ['spine'] }, { p: P(0, 0.93, -0.18), r: 0.3, bones: ['spine', 'chest', 0.5] },
    { p: P(0, 0.96, -0.36), r: 0.31, bones: ['chest'] }, { p: P(0, 1.02, -0.5), r: 0.22, bones: ['chest', 'head', 0.3] }, { p: P(0, 1.08, -0.6), r: 0.1, bones: ['head'] },
  ].map((r) => ({ ...r, color: FUR, belly: '#c9803c' })), 12)
  for (const s of ['L', 'R']) {
    const x = s === 'L' ? -1 : 1, limb = (a, b, c, r, colors) => {
      const [p0, p1, p2] = [at(a), at(b), at(c)], mid = (p, q, t) => p.clone().lerp(q, t)
      tube([
        { p: mid(p0, p1, -0.12), r: r[0] * 0.6, bones: [a] }, { p: mid(p0, p1, 0.1), r: r[0], bones: [a] }, { p: mid(p0, p1, 0.6), r: r[1], bones: [a] },
        { p: mid(p0, p1, 0.92), r: r[1] * 0.94, bones: [a, b, 0.35] }, { p: mid(p1, p2, 0.1), r: r[1] * 0.94, bones: [a, b, 0.7] },
        { p: mid(p1, p2, 0.5), r: r[2], bones: [b] }, { p: mid(p1, p2, 0.96), r: r[3], bones: [b, c, 0.4] },
      ].map((q, i) => ({ ...q, color: colors[i > 4 ? 1 : 0] })), 8)
    }
    limb(`arm${s}`, `fore${s}`, `hand${s}`, [0.125, 0.085, 0.082, 0.055], [FUR, DARK])
    limb(`leg${s}`, `shin${s}`, `foot${s}`, [0.17, 0.115, 0.075, 0.055], [FUR, DARK])
    for (const [bone, long] of [[`hand${s}`, 0.15], [`foot${s}`, 0.19]]) {
      const p = at(bone)
      lump(new SphereGeometry(1, 9, 6), bone, [p.x, 0.055, p.z - long * 0.35], [0.075, 0.05, long * 0.75], SKIN)
      for (let i = -1; i <= 1; i++) lump(new SphereGeometry(1, 6, 5), bone, [p.x + i * 0.045, 0.036, p.z - long * 0.95], [0.022, 0.03, 0.065], SKIN)
    }
    lump(new SphereGeometry(1, 8, 6), 'head', [x * 0.205, 1.24, -0.66], [0.05, 0.075, 0.03], FACE)
    lump(new SphereGeometry(1, 9, 7), 'head', [x * 0.076, 1.235, -0.862], [0.043, 0.05, 0.026], '#fff3c9', { shine: 0.55, low: 1 })
    lump(new SphereGeometry(1, 7, 6), 'head', [x * 0.07, 1.23, -0.886], [0.018, 0.027, 0.012], '#1a1020', { low: 1 })
    lump(new SphereGeometry(1, 7, 5), 'head', [x * 0.085, 1.3, -0.848], [0.075, 0.026, 0.05], GOLD, { rot: [0, 0, x * 0.32] })
  }
  lump(new SphereGeometry(1, 14, 10), 'head', [0, 1.21, -0.68], [0.195, 0.205, 0.2], GOLD)
  lump(new SphereGeometry(1, 12, 9), 'head', [0, 1.2, -0.775], [0.145, 0.155, 0.115], FACE)
  lump(new SphereGeometry(1, 12, 8), 'head', [0, 1.125, -0.862], [0.1, 0.072, 0.085], '#a9d3ea')
  lump(new SphereGeometry(1, 6, 5), 'head', [0, 1.165, -0.935], [0.032, 0.02, 0.018], '#27344f')
  lump(new SphereGeometry(1, 8, 5), 'head', [0, 1.088, -0.925], [0.058, 0.011, 0.02], '#27344f')
  // the mane: tufts that lie back over the shoulders
  const tuft = (bone, p, n, long, wide, color) => {
    const g = new ConeGeometry(wide, long, 5, 1), first = pos.length / 3, up = new Vector3(0, 1, 0), d = new Vector3(...n).normalize(), t = new Vector3(), m = new Vector3()
    const axis = new Vector3().crossVectors(up, d).normalize(), angle = Math.acos(Math.max(-1, Math.min(1, up.dot(d))))
    g.translate(0, long / 2, 0)
    for (let i = 0; i < g.attributes.position.count; i++) {
      t.fromBufferAttribute(g.attributes.position, i).applyAxisAngle(axis, angle); m.fromBufferAttribute(g.attributes.normal, i).applyAxisAngle(axis, angle)
      const far = Math.min(1, t.length() / long)
      push(t.x + p[0], t.y + p[1], t.z + p[2], m, far > 0.6 ? PALE : color, 0.7 + 0.3 * (m.y * 0.5 + 0.5), [bone])
    }
    for (let i = 0; i < g.index.count; i++) index.push(first + g.index.getX(i))
  }
  for (let i = 0; i < 15; i++) { const a = -2.5 + (i / 14) * 5; tuft('head', [Math.sin(a) * 0.15, 1.2 + Math.cos(a) * 0.15, -0.68], [Math.sin(a) * 0.9, Math.cos(a) * 0.9 + 0.1, 0.75], rnd.in(0.2, 0.28), 0.075, GOLD) }
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 11; i++) {
    const a = -1.55 + (i / 10) * 3.1, r = 0.24 + ring * 0.035
    tuft('chest', [Math.sin(a) * r, 0.98 - ring * 0.02 + Math.cos(a) * r, -0.52 + ring * 0.17], [Math.sin(a) * 0.55, Math.cos(a) * 0.4, 1], rnd.in(0.3, 0.42), 0.085, ring === 1 ? '#d97f22' : GOLD)
  }
  // the tail, thicker at its end, with pale rings
  const chain = ['hips', 'tail0', 'tail1', 'tail2', 'tail3', 'tail4'], rings = []
  for (let i = 0; i <= 15; i++) {
    const t = (i / 15) * 5.4, a = Math.min(5, Math.floor(t)), f = t - a
    const p = (n) => (n < 1 ? new Vector3(0, 0.88, 0.5) : n > 5 ? at('tail4').add(new Vector3(0, 0.24, 0.06)) : at(chain[n]))
    rings.push({ p: p(a).lerp(p(a + 1), f), r: i === 15 ? 0.01 : 0.052 + (i > 10 ? 0.022 * (i - 10) * 0.7 : 0), color: i % 3 === 2 ? GOLD : FUR, bones: a < 5 ? [chain[a], chain[a + 1], f * 0.5] : ['tail4'] })
  }
  tube(rings, 7)
  const g = new BufferGeometry()
  const set = (name, list, n, T = Float32Array) => g.setAttribute(name, new BufferAttribute(new T(list), n))
  set('position', pos, 3); set('normal', nor, 3); set('color', col, 3); set('glow', glow, 1); set('skinIndex', si, 4, Uint16Array); set('skinWeight', sw, 4)
  g.setIndex(index)
  return g
}

// Angles of the joints for one moment: [x, y, z] in the order of JOINTS.
const POSES = {
  // a gallop: hind legs push, the back stretches, the arms reach and pull
  run({ phase }, set) {
    const a = phase, s = Math.sin(a), c = Math.cos(a)
    set('hips', 0.3 * s, 0, 0); set('spine', -0.32 * s); set('chest', -0.12 * s); set('head', 0.12 * s + 0.08)
    for (const [k, late] of [['L', 0], ['R', 0.55]]) {
      const f = Math.sin(a + 0.4 - late), h = Math.sin(a + Math.PI * 0.85 - late)
      set(`arm${k}`, f * 0.95 + 0.1); set(`fore${k}`, Math.max(0, Math.cos(a + 0.4 - late)) * 1.15 - 0.1); set(`hand${k}`, -f * 0.6)
      set(`leg${k}`, h * 0.95); set(`shin${k}`, -Math.max(0, Math.cos(a + Math.PI * 0.85 - late)) * 1.25); set(`foot${k}`, 0.3 - h * 0.5)
    }
    return 0.1 * Math.max(0, c) + 0.04
  },
  leap(_, set) {
    set('hips', 0.12); set('spine', -0.2); set('chest', -0.15); set('head', -0.05)
    for (const k of ['L', 'R']) { set(`arm${k}`, 1.5, 0, k === 'L' ? -0.2 : 0.2); set(`fore${k}`, 0.15); set(`hand${k}`, 0.3); set(`leg${k}`, -0.95); set(`shin${k}`, -0.3); set(`foot${k}`, -0.6) }
    return 0
  },
  sit({ time }, set) {
    const breath = Math.sin(time * 1.8) * 0.03
    set('hips', 0.85); set('spine', -0.05 + breath); set('chest', -0.15); set('head', -0.68, Math.sin(time * 0.7) * 0.5, Math.sin(time * 0.9) * 0.15)
    for (const k of ['L', 'R']) { const o = k === 'L' ? 1 : -1; set(`arm${k}`, -0.45, 0, o * 0.12); set(`fore${k}`, 0.1); set(`hand${k}`, 0.2); set(`leg${k}`, 0.75, 0, -o * 0.35); set(`shin${k}`, -1.5); set(`foot${k}`, 0.75) }
    return -0.36
  },
  // up on its hind legs, beating the ground with both hands
  stand({ time }, set) {
    const beat = Math.sin(time * 11), up = Math.max(0, beat)
    set('hips', 0.75 + 0.12 * beat); set('spine', 0.12); set('chest', 0.05 + 0.1 * beat); set('head', -0.75 - 0.12 * beat, 0, Math.sin(time * 5.5) * 0.12)
    for (const k of ['L', 'R']) { const o = k === 'L' ? 1 : -1; set(`arm${k}`, 0.2 + up * 1.7, 0, -o * 0.25); set(`fore${k}`, 0.5 + up * 0.6); set(`hand${k}`, -0.4); set(`leg${k}`, -0.6, 0, -o * 0.12); set(`shin${k}`, -0.35); set(`foot${k}`, 0.2) }
    return 0.05 * up
  },
  // on four feet at an edge, looking down, the head to one side
  peer({ time }, set) {
    set('hips', -0.12); set('spine', 0.1); set('chest', 0.28); set('head', 0.72, 0, Math.sin(time * 1.4) * 0.35)
    for (const k of ['L', 'R']) { set(`arm${k}`, -0.05); set(`fore${k}`, 0.25); set(`hand${k}`, -0.1); set(`leg${k}`, 0.1); set(`shin${k}`, -0.1); set(`foot${k}`, 0) }
    return -0.05
  },
  tumble(_, set) {
    set('hips', 0.6); set('spine', 0.6); set('chest', 0.5); set('head', 0.8)
    for (const k of ['L', 'R']) { set(`arm${k}`, 1.1); set(`fore${k}`, 1.5); set(`hand${k}`, 0); set(`leg${k}`, 1); set(`shin${k}`, -1.9); set(`foot${k}`, 0) }
    return 0
  },
  hold({ time }, set) {
    const pull = Math.sin(time * 9) * 0.08
    set('hips', 0.95); set('spine', 0.05 + pull); set('chest', 0.1); set('head', -0.7, 0, pull * 2)
    for (const k of ['L', 'R']) { const o = k === 'L' ? 1 : -1; set(`arm${k}`, 0.75 + pull, 0, o * 0.45); set(`fore${k}`, 0.85); set(`hand${k}`, 0.2); set(`leg${k}`, -0.7, 0, -o * 0.2); set(`shin${k}`, -0.45); set(`foot${k}`, 0.25) }
    return 0
  },
}

export default function makeMonkey(look) {
  const material = new MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uHaze: look.u.uHaze, uGlow: look.u.uGlow, uStars: look.u.uStars })
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHaze, uGlow; uniform float uStars; varying float vGlow;')
      .replace('#include <opaque_fragment>', `outgoingLight += (uHaze * 0.35 + uGlow * 0.55) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 4.5) * (1.0 - vGlow);
        outgoingLight += diffuseColor.rgb * vGlow * (0.6 + 2.2 * uStars);
        #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'monkey'
  const bones = {}, rest = {}, want = {}, root = new Group(), turn = new Group()
  for (const n of NAMES) {
    const [parent] = JOINTS[n]
    bones[n] = new Bone()
    rest[n] = at(n).sub(parent ? at(parent) : new Vector3())
    bones[n].position.copy(rest[n])
    want[n] = [0, 0, 0]
    if (parent) bones[parent].add(bones[n])
  }
  const mesh = new SkinnedMesh(body(), material)
  mesh.add(bones.hips)
  mesh.bind(new Skeleton(NAMES.map((n) => bones[n])))
  mesh.castShadow = true
  mesh.frustumCulled = false
  turn.add(mesh)
  root.add(turn)
  const set = (n, x = 0, y = 0, z = 0) => { want[n][0] = x; want[n][1] = y; want[n][2] = z }
  const state = { phase: 0, time: 0 }
  let lift = 0, reached = 0, spin = 0

  return {
    root,
    get phase() { return state.phase },
    update(dt, { move = 'run', speed = 0, reach = 0 } = {}) {
      state.time += dt
      state.phase += dt * Math.min(15, 5 + speed * 0.62)
      const up = POSES[move](state, set)
      const soft = 1 - Math.exp(-dt * (move === 'run' ? 26 : 13))
      reached += (reach - reached) * (1 - Math.exp(-dt * 8))
      if (reached > 0.02) { want.armR[0] += (1.5 - want.armR[0]) * reached; want.foreR[0] += (0.1 - want.foreR[0]) * reached; want.head[0] -= 0.15 * reached }
      for (let i = 0; i < 5; i++) set(`tail${i}`, Math.sin(state.time * 5 - i * 0.7 + (move === 'run' ? state.phase : 0) * 0.4) * 0.14 - (move === 'sit' || move === 'peer' ? 0.12 : -0.1), Math.sin(state.time * 2.6 - i * 0.6) * 0.2, 0)
      for (const n of NAMES) { const r = bones[n].rotation, w = want[n]; r.x += (w[0] - r.x) * soft; r.y += (w[1] - r.y) * soft; r.z += (w[2] - r.z) * soft }
      lift += (up - lift) * soft
      spin = move === 'tumble' ? spin + dt * 13 : spin % (Math.PI * 2) > 0.2 ? Math.min(Math.ceil(spin / (Math.PI * 2)) * Math.PI * 2, spin + dt * 13) : 0
      turn.position.set(0, lift + 0.55 * (spin ? 1 : 0) - Math.cos(spin) * 0.55 * (spin ? 1 : 0), 0)
      turn.rotation.x = spin
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); mesh.skeleton.dispose() },
  }
}

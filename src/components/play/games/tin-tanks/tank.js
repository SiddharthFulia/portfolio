// A tin tank with a key in its back. While its lid is on nobody sees who drives it. The
// first hit throws the lid off and the driver looks out; the second one takes the toy
// apart, its pieces stay in the sand, and the driver jumps on the rim of the sandbox.
//
//   const tank = makeTank(look, { color, seat, env, own, cheap, shadow })
//   tank.show({ x, z, turn, aim, speed, spin, lid, safe, free, free01 }, dt, time)    turn and aim as rotation.y
//   tank.fired(), tank.popLid(), tank.fallApart(x, z, seatOnRim, solid), tank.whole()
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry,
  RepeatWrapping, ShaderMaterial, SphereGeometry, SRGBColorSpace, TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import makeAvatar from '../../characters/avatar.js'

const CREAM = '#f4ead3', DARK = '#2b2a2e', BRASS = '#d8a93f', STEEL = '#aeb4bd'
const TOP = 0.465, DRIVER = 0.44 // the edge of the hatch, and how small a driver is
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }

const tint = (g, color) => {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count, out = new Float32Array(n * 3), c = new Color(color)
  for (let i = 0; i < n; i++) out.set([c.r, c.g, c.b], i * 3)
  o.deleteAttribute('uv')
  o.setAttribute('color', new BufferAttribute(out, 3))
  return o
}

// ── the parts, made once for every colour ──
function hull(color) {
  const c = new Color(color), pale = c.clone().lerp(new Color('#ffffff'), 0.28), deep = c.clone().multiplyScalar(0.62), parts = [
    tint(new RoundedBoxGeometry(0.28, 0.22, 0.60, 2, 0.05).translate(0, 0.20, 0), deep),
    tint(new RoundedBoxGeometry(0.56, 0.035, 0.62, 2, 0.015).translate(0, 0.262, 0), c),
    tint(new RoundedBoxGeometry(0.42, 0.085, 0.50, 3, 0.035).translate(0, 0.305, 0.02), c),
    tint(new BoxGeometry(0.562, 0.012, 0.624).translate(0, 0.262, 0), CREAM),
    tint(new BoxGeometry(0.05, 0.004, 0.46).translate(-0.165, 0.349, 0.02), pale), tint(new BoxGeometry(0.05, 0.004, 0.46).translate(0.165, 0.349, 0.02), pale),
  ]
  for (const s of [-1, 1]) {
    parts.push(tint(new CylinderGeometry(0.045, 0.045, 0.05, 14).rotateX(Math.PI / 2).translate(s * 0.13, 0.295, -0.30), STEEL), tint(new SphereGeometry(0.036, 12, 8).translate(s * 0.13, 0.295, -0.315), '#ffe9a0'))
    for (let i = 0; i < 4; i++) parts.push(tint(new SphereGeometry(0.013, 6, 4).translate(s * 0.255, 0.281, -0.24 + i * 0.16), CREAM))
  }
  return mergeGeometries(parts)
}

const LONG = 0.42, R = 0.112, WIDE = 0.145
/** The belt: a strip around two wheels, with its picture running along it. */
function belt(x) {
  const round = Math.PI * R, all = 2 * LONG + 2 * round, steps = 44, at = [], to = [], uv = [], index = []
  for (let i = 0; i <= steps; i++) {
    let s = (i / steps) * all, y, z, ny, nz
    if (s < LONG) { y = R; z = LONG / 2 - s; ny = 1; nz = 0 } else if (s < LONG + round) { const a = (s - LONG) / R; ny = Math.cos(a); nz = -Math.sin(a); y = ny * R; z = -LONG / 2 + nz * R } else if (s < 2 * LONG + round) { y = -R; z = -LONG / 2 + (s - LONG - round); ny = -1; nz = 0 } else { const a = (s - 2 * LONG - round) / R; ny = -Math.cos(a); nz = Math.sin(a); y = ny * R; z = LONG / 2 + nz * R }
    for (const side of [-1, 1]) { at.push(x + (side * WIDE) / 2, y + R, z); to.push(0, ny, nz); uv.push(side < 0 ? 0 : 1, ((i / steps) * all) / 0.09) }
    if (i < steps) { const k = i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('normal', new BufferAttribute(new Float32Array(to), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  return g
}
function wheels(x) {
  const side = x < 0 ? -1 : 1, parts = [tint(new RoundedBoxGeometry(WIDE - 0.02, 2 * R - 0.03, LONG + 2 * R - 0.04, 3, R - 0.02).translate(x, R, 0), DARK)]
  for (const z of [-LONG / 2, 0, LONG / 2]) {
    const r = z ? 0.075 : 0.058
    parts.push(tint(new CylinderGeometry(r, r, 0.03, 18).rotateZ(Math.PI / 2).translate(x + side * (WIDE / 2 - 0.004), R, z), CREAM), tint(new CylinderGeometry(0.02, 0.02, 0.04, 10).rotateZ(Math.PI / 2).translate(x + side * (WIDE / 2 + 0.004), R, z), BRASS))
  }
  return mergeGeometries(parts)
}
function ridges() {
  const c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = 32; c.height = 32
  g.fillStyle = '#3a383d'; g.fillRect(0, 0, 32, 32)
  g.fillStyle = '#17161a'; g.fillRect(0, 0, 32, 11)
  g.fillStyle = '#5a575e'; g.fillRect(0, 11, 32, 3)
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  return t
}
function turret(color) {
  const c = new Color(color)
  return mergeGeometries([
    tint(new CylinderGeometry(0.172, 0.195, 0.115, 30, 1, true).translate(0, TOP - 0.0575, 0), c), tint(new TorusGeometry(0.163, 0.016, 8, 30).rotateX(Math.PI / 2).translate(0, TOP, 0), CREAM),
    tint(new CylinderGeometry(0.152, 0.152, 0.01, 24).translate(0, TOP - 0.045, 0), DARK), tint(new RoundedBoxGeometry(0.15, 0.10, 0.10, 2, 0.03).translate(0, TOP - 0.06, -0.17), c.clone().multiplyScalar(0.75)),
  ])
}
const barrel = (color) => mergeGeometries([
  tint(new CylinderGeometry(0.038, 0.044, 0.44, 16).rotateX(Math.PI / 2).translate(0, 0, -0.40), color),
  tint(new CylinderGeometry(0.058, 0.052, 0.08, 18).rotateX(Math.PI / 2).translate(0, 0, -0.615), CREAM), tint(new CylinderGeometry(0.036, 0.036, 0.004, 14).rotateX(Math.PI / 2).translate(0, 0, -0.657), DARK),
])
/** The lid: a dome with one to six cream stripes, so that nobody needs the colour to know it. */
function lid(color, stripes) {
  const dome = tint(new SphereGeometry(0.165, 72, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.72, 1), color), at = dome.attributes.position, c = dome.attributes.color, cream = new Color(CREAM)
  for (let i = 0; i < at.count; i += 3) {
    const x = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, z = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3
    const a = (Math.atan2(x, -z) / (Math.PI * 2) + 1) * stripes, off = Math.abs(a - Math.round(a)) / stripes
    if (off < 0.043) for (let k = 0; k < 3; k++) c.setXYZ(i + k, cream.r, cream.g, cream.b)
  }
  return mergeGeometries([dome, tint(new TorusGeometry(0.166, 0.014, 8, 30).rotateX(Math.PI / 2), STEEL), tint(new SphereGeometry(0.028, 12, 8).translate(0, 0.128, 0), BRASS)])
}
const key = () => mergeGeometries([
  tint(new CylinderGeometry(0.014, 0.014, 0.10, 8).rotateX(Math.PI / 2).translate(0, 0, 0.03), BRASS),
  ...[-1, 1].map((s) => tint(new TorusGeometry(0.045, 0.016, 8, 18).translate(s * 0.05, 0, 0.075), BRASS)),
])
const gear = () => mergeGeometries([tint(new CylinderGeometry(0.065, 0.065, 0.024, 16), BRASS), ...Array.from({ length: 8 }, (_, i) => tint(new BoxGeometry(0.03, 0.024, 0.024).translate(0.075, 0, 0).rotateY((i * Math.PI) / 4), BRASS))])
function spring() {
  const parts = []
  for (let i = 0; i < 5; i++) parts.push(tint(new TorusGeometry(0.05, 0.010, 6, 16).rotateX(Math.PI / 2 + 0.18).translate(0, i * 0.038, 0), STEEL))
  return mergeGeometries(parts)
}

// Under the own tank: a bright ring, with a mark for each shell that is ready.
const ring = (color) => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  uniforms: { uColor: { value: new Color(color) }, uFree: { value: 3 }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vP; void main() { vP = (uv - 0.5) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vP; uniform vec3 uColor; uniform float uFree, uTime;
    float band(float r, float a, float b) { float e = fwidth(r); return smoothstep(a - e, a + e, r) * (1.0 - smoothstep(b - e, b + e, r)); }
    void main() {
      float r = length(vP), a = atan(vP.x, vP.y) / 6.28318 + 0.5, third = a * 3.0, gap = smoothstep(0.40, 0.42, abs(fract(third) - 0.5));
      float full = clamp(uFree - floor(third), 0.0, 1.0), lit = step(fract(third), 0.09 + full * 0.82);
      vec4 c = vec4(0.07, 0.05, 0.03, band(r, 0.72, 0.98) * 0.62 * (1.0 - gap));
      c = mix(c, vec4(mix(uColor * 0.8, vec3(1.0, 0.97, 0.88), step(0.999, full)), 1.0), band(r, 0.77, 0.93) * (1.0 - gap) * lit);
      gl_FragColor = c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})

let shared = null
const parts = () => (shared ??= { belts: [belt(-0.215), belt(0.215)], wheels: [wheels(-0.215), wheels(0.215)], key: key(), gear: gear(), spring: spring(), ridges: ridges() })

export default function makeTank(look, { color, seat, env, own, cheap, shadow }) {
  const all = parts(), group = new Group(), body = new Group(), tower = new Group()
  const tin = new MeshStandardMaterial({ vertexColors: true, roughness: 0.30, metalness: 0.42, envMap: env, envMapIntensity: 1.15 }), brass = new MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.75, envMap: env, envMapIntensity: 1.3 })
  // What is small or lies under the hull throws no shadow of its own: each one more is drawn twice.
  const mesh = (g, m = tin, shade = true) => { const o = new Mesh(g, m); o.castShadow = shade; o.receiveShadow = true; return o }
  const chassis = hull(color), lower = mesh(mergeGeometries([chassis, ...all.wheels])), winds = mesh(all.key, brass, false), top = mesh(turret(color)), gun = mesh(barrel(color)), cap = mesh(lid(color, seat + 1))
  const belts = all.belts.map((g) => { const map = all.ridges.clone(); map.needsUpdate = true; return mesh(g, new MeshStandardMaterial({ map, roughness: 0.9 }), false) })
  winds.position.set(0, 0.30, 0.29)
  gun.position.y = TOP - 0.055
  cap.position.y = TOP
  tower.add(top, gun, cap)
  body.add(lower, ...belts, winds, tower)
  group.add(body)
  const under = own ? new Mesh(new PlaneGeometry(1.45, 1.45).rotateX(-Math.PI / 2), ring(color)) : null
  if (under) { under.position.y = 0.012; under.renderOrder = 3; group.add(under) }
  const driver = makeAvatar(look, { cheap, shadow })
  driver.root.scale.setScalar(DRIVER)
  driver.root.visible = false
  group.add(driver.root)

  // What lies about: the lid, and after the second hit everything else.
  const loose = new Group(), bits = []
  const bit = (o, high) => { const b = { o, high, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, va: 0, b: 0, vb: 0, still: false }; o.visible = false; loose.add(o); bits.push(b); return b }
  const flown = bit(mesh(cap.geometry), 0.02), rest = [
    bit(mesh(chassis), -0.09), bit(mesh(top.geometry.clone().translate(0, -TOP + 0.06, 0)), 0.05), bit(mesh(gun.geometry.clone().translate(0, 0, 0.4)), 0.05),
    ...all.wheels.map((g, i) => bit(mesh(g.clone().translate(i ? -0.215 : 0.215, -R, 0).rotateZ(Math.PI / 2)), 0.07)), bit(mesh(all.key, brass, false), 0.03),
    ...[all.gear, all.gear, all.gear].map((g) => bit(mesh(g, brass, false), 0.02)), ...[all.spring, all.spring].map((g) => bit(mesh(g, brass, false), 0.05)),
  ]
  const toss = (b, x, y, z, out, up) => {
    const a = Math.random() * Math.PI * 2, v = out * (0.5 + 0.7 * Math.random())
    Object.assign(b, { on: true, still: false, x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.7 + 0.5 * Math.random()), a: Math.random() * 6, va: (Math.random() - 0.5) * 9, b: 0, vb: (Math.random() - 0.5) * 16 })
    b.o.visible = true
  }
  let kick = 0, lost = 0, jump = null, wound = 0, gone = false, solid = () => false

  const tank = {
    group, loose, driver,
    height: 0.98,
    show(p, dt, time) {
      body.visible = !gone
      if (under) under.visible = !gone
      if (gone) return
      group.position.set(p.x, 0, p.z)
      body.rotation.y = p.turn
      kick = Math.max(0, kick - dt * 5)
      // A push back when it fires, a dip when it drives off.
      body.rotation.x = 0
      tower.rotation.y = p.aim - p.turn
      gun.position.z = p.back + 0.13 * kick * kick
      body.position.y = 0.006 * Math.abs(Math.sin(time * 26)) * Math.min(1, Math.abs(p.speed) / 2)
      wound += dt * (0.8 + Math.abs(p.speed) * 3.4)
      winds.rotation.z = wound
      belts.forEach((b, i) => { b.material.map.offset.y -= ((p.speed + (i ? 1 : -1) * p.spin * 0.215) * dt) / 0.09 })
      cap.visible = !!p.lid
      lost = p.lid ? 0 : Math.min(1, lost + dt * 3.2)
      driver.root.visible = !p.lid
      if (!p.lid) {
        const up = ease(lost), over = Math.sin(Math.min(1, lost) * Math.PI) * 0.10
        driver.root.position.set(0, -0.32 + 0.385 * up + over, 0)
        driver.root.rotation.y = p.aim
        driver.update(dt, { move: p.safe ? 'cheer' : 'stand', speed: 0 })
      }
      // Safe for a moment after the lid is gone: it blinks.
      const pale = p.safe && Math.sin(time * 34) > 0
      tin.emissive.set(pale ? '#ffffff' : '#000000')
      tin.emissiveIntensity = pale ? 0.35 : 0
      if (under) { under.material.uniforms.uFree.value = p.free; under.material.uniforms.uTime.value = time }
    },
    /** What flies and rolls about, and the driver on the way to the rim. */
    step(dt, cheer) {
      for (const b of bits) {
        if (!b.on || b.still) continue
        b.vy -= 13 * dt
        let x = b.x + b.vx * dt, z = b.z + b.vz * dt
        if (b.y < 0.6 && solid(x, b.z)) { b.vx *= -0.4; x = b.x }
        if (b.y < 0.6 && solid(x, z)) { b.vz *= -0.4; z = b.z }
        b.x = x; b.z = z; b.y += b.vy * dt; b.a += b.va * dt; b.b += b.vb * dt
        if (b.y < b.high && b.vy < 0) {
          b.y = b.high
          if (b.vy < -1.4) { b.vy *= -0.34; b.vx *= 0.6; b.vz *= 0.6; b.va *= 0.6; b.vb *= 0.45 } else { b.vy = 0; b.vx *= Math.exp(-dt * 9); b.vz *= Math.exp(-dt * 9); b.va *= Math.exp(-dt * 9); b.vb = 0; b.b += (Math.round(b.b / Math.PI) * Math.PI - b.b) * (1 - Math.exp(-dt * 14)) }
          if (!b.vy && Math.hypot(b.vx, b.vz) < 0.02) { b.still = true; b.b = Math.round(b.b / Math.PI) * Math.PI }
        }
        b.o.position.set(b.x, b.y, b.z)
        b.o.rotation.set(b.b, b.a, 0, 'YXZ')
      }
      if (!jump) return
      jump.k = Math.min(1, jump.k + dt / 0.95)
      const k = jump.k, high = k * jump.y + Math.sin(k * Math.PI) * 2.1
      driver.root.visible = true
      driver.root.position.set(jump.x0 + (jump.x - jump.x0) * k, high + (1 - k) * 0.1, jump.z0 + (jump.z - jump.z0) * k).sub(group.position)
      driver.root.rotation.y = jump.turn + (1 - ease(k)) * 7
      driver.update(dt, { move: k < 1 ? 'fall' : cheer ? 'cheer' : 'stand', speed: 0 })
    },
    fired() { kick = 1 },
    popLid() { toss(flown, group.position.x, TOP + 0.1, group.position.z, 1.6, 5.0) },
    /** rim: { x, y, z, turn }, where the driver sits from now on. */
    fallApart(rim, wall) {
      if (gone) return
      gone = true
      solid = wall
      const { x, z } = group.position
      if (cap.visible) toss(flown, x, TOP, z, 1.6, 5)
      rest.forEach((b, i) => toss(b, x, 0.2, z, i ? 1.9 : 0.25, i ? 3.6 : 1.6))
      jump = { k: 0, x0: x, z0: z, ...rim }
    },
    whole() {
      gone = false; jump = null; lost = 0; kick = 0
      driver.root.visible = false
      for (const b of bits) { b.on = false; b.o.visible = false }
    },
    get gone() { return gone },
    dispose() { driver.dispose(); belts.forEach((b) => b.material.map.dispose()) },
  }
  return tank
}

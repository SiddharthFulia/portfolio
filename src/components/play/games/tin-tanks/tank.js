// A tin tank with a key in its back. While its lid is on nobody sees who drives it. The
// first hit throws the lid off and the driver looks out; the second one takes the toy
// apart, its pieces stay in the sand, and the driver jumps on the rim of the sandbox.
//
//   const tank = makeTank(look, { color, seat, own, cheap, shadow })
//   tank.show({ x, z, turn, aim, speed, spin, lid, safe, free, free01 }, dt, time)    turn and aim as rotation.y
//   tank.fired(), tank.popLid(), tank.fallApart(x, z, seatOnRim, solid), tank.whole()
//   tank.draw(tins)     every frame, after it was moved: what there is of it, in ./tins.js
import { Color, Group, Matrix4, Mesh, Object3D, PlaneGeometry, ShaderMaterial } from 'three'
import makeAvatar from '../../characters/avatar.js'
import { R, TOP } from './tins.js'

const DRIVER = 0.44 // how small a driver is
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }

// How the parts lie by themselves in the sand, and the wheels at the sides of a whole tank.
const flat = new Matrix4().makeRotationZ(Math.PI / 2), round = new Matrix4().makeRotationY(Math.PI)
const LIES = { hull: new Matrix4(), turret: new Matrix4().makeTranslation(0, 0.06 - TOP, 0), gun: new Matrix4().makeTranslation(0, 0, 0.4), left: flat.clone().multiply(round), right: flat }
const AT = [round.clone().setPosition(-0.215, R, 0), new Matrix4().makeTranslation(0.215, R, 0)]
const PIECES = [['hull', -0.09, LIES.hull], ['turret', 0.05, LIES.turret], ['gun', 0.05, LIES.gun], ['wheel', 0.07, LIES.left], ['wheel', 0.07, LIES.right], ['key', 0.03], ['gear', 0.02], ['gear', 0.02], ['gear', 0.02], ['spring', 0.05], ['spring', 0.05]]
const at = new Matrix4()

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

export default function makeTank(look, { color, seat, own, cheap, shadow }) {
  // Where the parts of the whole tank are. Only the driver and the ring under the own one are drawn from here.
  const group = new Group(), place = new Group(), body = new Object3D(), tower = new Object3D(), gun = new Object3D(), winds = new Object3D(), cap = new Object3D(), run = [0, 0]
  winds.position.set(0, 0.30, 0.29)
  gun.position.y = TOP - 0.055
  cap.position.y = TOP
  tower.add(gun, cap)
  body.add(winds, tower)
  place.add(body)
  const under = own ? new Mesh(new PlaneGeometry(1.45, 1.45).rotateX(-Math.PI / 2), ring(color)) : null
  if (under) { under.position.y = 0.012; under.renderOrder = 3; group.add(under) }
  const driver = makeAvatar(look, { cheap, shadow })
  driver.root.scale.setScalar(DRIVER)
  driver.root.visible = false
  group.add(driver.root)

  // What lies about: the lid, and after the second hit everything else.
  const bit = (kind, high, lies) => ({ o: new Object3D(), kind, high, lies, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, va: 0, b: 0, vb: 0, still: false })
  const flown = bit('lid', 0.02), rest = PIECES.map((p) => bit(...p)), bits = [flown, ...rest]
  const toss = (b, x, y, z, out, up) => {
    const a = Math.random() * Math.PI * 2, v = out * (0.5 + 0.7 * Math.random())
    Object.assign(b, { on: true, still: false, x, y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: up * (0.7 + 0.5 * Math.random()), a: Math.random() * 6, va: (Math.random() - 0.5) * 9, b: 0, vb: (Math.random() - 0.5) * 16 })
  }
  let kick = 0, lost = 0, jump = null, wound = 0, pale = 0, gone = false, solid = () => false

  const tank = {
    group, driver,
    height: 0.98,
    show(p, dt, time) {
      if (under) under.visible = !gone
      if (gone) return
      group.position.set(p.x, 0, p.z)
      place.position.copy(group.position)
      body.rotation.y = p.turn
      kick = Math.max(0, kick - dt * 5)
      // A push back when it fires, a dip when it drives off.
      body.rotation.x = 0
      tower.rotation.y = p.aim - p.turn
      gun.position.z = p.back + 0.13 * kick * kick
      body.position.y = 0.006 * Math.abs(Math.sin(time * 26)) * Math.min(1, Math.abs(p.speed) / 2)
      wound += dt * (0.8 + Math.abs(p.speed) * 3.4)
      winds.rotation.z = wound
      run.forEach((v, i) => { run[i] = (v - ((p.speed + (i ? 1 : -1) * p.spin * 0.215) * dt) / 0.09) % 1 })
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
      pale = p.safe && Math.sin(time * 34) > 0 ? 0.35 : 0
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
    draw(tins) {
      if (group.visible && !gone) {
        place.updateMatrixWorld(true)
        tins.put('hull', body.matrixWorld, seat, pale)
        for (const side of AT) tins.put('wheel', at.multiplyMatrices(body.matrixWorld, side), seat, pale)
        tins.put('turret', tower.matrixWorld, seat, pale)
        tins.put('gun', gun.matrixWorld, seat, pale)
        tins.put('key', winds.matrixWorld, seat)
        tins.belts(body.matrixWorld, run)
        if (cap.visible) tins.put('lid', cap.matrixWorld, seat, pale)
      }
      for (const b of bits) {
        if (!b.on) continue
        b.o.updateMatrix()
        tins.put(b.kind, b.lies ? at.multiplyMatrices(b.o.matrix, b.lies) : b.o.matrix, seat)
      }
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
      for (const b of bits) b.on = false
    },
    get gone() { return gone },
    dispose() { driver.dispose() },
  }
  return tank
}

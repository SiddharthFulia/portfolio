// What a thing does when somebody runs into it. It leaves the row it was drawn
// in and comes apart into its pieces (things.js), and each piece answers in its
// own way: a board tips over, a lamp rolls off, a drum rolls away, a cloth
// swallows a head, a pipe leaks, sheet metal keeps the dent.
//
//   const wreck = makeWreck({ things, bits, sounds })
//   wreck.hit({ kind, where, hit, side, force, dx, high, x, room })
//       kind   0 lies low, 1 hangs down; where: the place; hit, side: hits.js
//       force  about 1, more when it was fast
//       dx     where the runner is, seen from the middle of the thing; high: over the ground
//       x      of the thing; room: { left, right } metres free beside it
//   wreck.update(dt, z)   every frame, in the time of the fall: where it stands now
//   wreck.show(on)        every piece once, for the shaders
//   wreck.clear()         whole again, and gone
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)') // then they sit in front of it: a knock, and nothing comes down on them
const { sin, cos, exp, PI, min, max, abs, sign } = Math
const clamp = (v, a = 0, b = 1) => max(a, min(b, v))
const soft = (t) => { t = clamp(t); return t * t * (3 - 2 * t) }
const bell = (d, wide) => exp(-(d * d) / (wide * wide))
// Swings and comes to rest: so far, so fast, so soon.
const swing = (t, far, fast, rest) => (calm.matches || t < 0 ? 0 : far * sin(t * fast) * exp(-t * rest))
const PULL = 13, GROUND = 0.07, EDGE = 3.2 // the way ends there: a platform, a railing, a wall
const WOOD = ['#8a6546', '#b9834f', '#fbf0da'], TINS = ['#e2442a', '#3f8fa8', '#fbf0da'], SPOTS = [[-1.18, 0.6], [-0.95, -0.35], [1.2, 0.5]]

export default function makeWreck({ things, bits, sounds }) {
  const { pieces } = things
  let w = null
  const pos = new Vector3(), turn = new Quaternion(), size = new Vector3(), angles = new Euler(), m = new Matrix4(), back = new Matrix4()

  // ── moving the pieces ──
  const put = (name, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 } = {}) => {
    const { turns: [px, py, pz] } = w.parts[name]
    m.compose(pos.set(px + x, py + y, pz + z), turn.setFromEuler(angles.set(rx, ry, rz)), size.setScalar(s))
    w.at[name].copy(m).multiply(back.makeTranslation(-px, -py, -pz))
  }
  const follow = (name, owner) => w.at[name].copy(w.at[owner])
  const glow = (name, k) => {
    const { look } = w.parts[name].mesh.geometry.attributes
    if (w.glow[name] === k) return
    w.glow[name] = k
    for (let i = 0; i < look.count; i++) look.setY(i, 1.6 * k)
    look.needsUpdate = true
  }
  const after = (at, what) => w.cues.push([at, what])
  const here = (x, y, z) => ({ x: w.x + x, y, z: w.z + z })

  // Something that comes off its owner at a moment, flies, bounces and rolls out.
  const loosen = (name, owner, at, v, { r = 0.09, flat = false, land } = {}) => { w.loose[name] = { owner, at, r, flat, land, vx: v[0], vy: v[1], vz: v[2], on: false, rx: 0, ry: 0, rz: 0 } }
  const flies = (name, dt) => {
    const o = w.loose[name], { turns } = w.parts[name]
    if (w.t < o.at || calm.matches) return follow(name, o.owner)
    if (!o.on) { o.on = true; pos.set(...turns).applyMatrix4(w.at[o.owner]); o.x = pos.x; o.y = pos.y; o.z = pos.z }
    o.vy -= PULL * dt
    o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt
    if (abs(w.x + o.x) > EDGE && (w.x + o.x) * o.vx > 0) o.vx *= -0.4
    const floor = GROUND + o.r
    if (o.y < floor) {
      o.y = floor
      if (!o.down) { o.down = true; o.land?.(o) }
      const hard = -o.vy
      o.vy = hard > 0.9 ? hard * 0.36 : 0
      if (hard > 0.9) { o.vx *= 0.8; o.vz *= 0.8 }
    }
    const lies = o.down && !o.vy
    if (lies) { const k = exp(-dt * (o.flat ? 7 : 1.6)); o.vx *= k; o.vz *= k }
    if (o.flat && o.down) { const k = 1 - exp(-dt * 14); o.rx += (PI * Math.round(o.rx / PI) - o.rx) * k; o.rz += (PI * Math.round(o.rz / PI) - o.rz) * k; o.ry += o.vx * dt * 3 } else { const k = o.flat ? 3 : 1 / o.r; o.rx += o.vz * k * dt; o.rz -= o.vx * k * dt }
    return put(name, { x: o.x - turns[0], y: o.y - turns[1], z: o.z - turns[2], rx: o.rx, ry: o.ry, rz: o.rz })
  }
  // A lamp that has had a knock: it flickers, and after a while it is out.
  const flickers = (name, out) => { const { t } = w; if (calm.matches) return glow(name, t > out ? 0.06 : 1); glow(name, t > out ? 0.06 : t > out * 0.35 && sin(t * 61 + out * 40) * sin(t * 23) > 0.15 ? 0.15 : 1) }

  // Every point of a piece moved by a rule: `rule(x, y, z, out)` changes out.
  const out = [0, 0, 0]
  const bent = (name, rule, front) => {
    const { mesh: { geometry: { attributes: { position, normal } } }, still } = w.parts[name], a = position.array
    for (let i = 0; i < a.length; i += 3) {
      const x = still[i], y = still[i + 1], z = still[i + 2]
      out[0] = x; out[1] = y; out[2] = z
      rule(x, y, z, out)
      a[i] = out[0]; a[i + 1] = out[1]; a[i + 2] = out[2]
      if (!front || z < front) continue
      const c = out[2] - z
      out[2] = z; rule(x + 0.02, y, z, out); const dx = (out[2] - z - c) / 0.02
      out[2] = z; rule(x, y + 0.02, z, out); const dy = (out[2] - z - c) / 0.02, l = 1 / Math.sqrt(dx * dx + dy * dy + 1)
      normal.setXYZ(i / 3, -dx * l, -dy * l, l)
    }
    position.needsUpdate = true
    if (front) normal.needsUpdate = true
  }

  // ── the six things: what happens at which moment, and how it moves ──
  const lamps = (owner, when, fast = 1) => ['lampL', 'lampR'].forEach((name, i) => {
    const o = i ? 1 : -1, off = when[i]
    if (off !== null) loosen(name, owner, off, [o * (0.7 + 0.3 * w.force) * fast, 2.6 + i * 0.5, w.hit === 'side' ? 1.3 : 0.5 - i * 0.7], { land: () => sounds.thing('lamp') })
    else w.loose[name] = { owner, at: Infinity }
  })
  const lampsMove = (dt) => { flies('lampL', dt); flies('lampR', dt); flickers('lampL', 0.75); flickers('lampR', 1.15) }
  const splinters = (n, y, z) => bits.paper(n, { ...here(w.dx, y, z), wide: 5, tall: 0.4, color: WOOD, size: 0.05, up: 3.2, fall: 10, life: 0.9, speed: 2.4 })

  const barrier = {
    begin({ hit, side }) {
      lamps('board', { trip: [0.1, 0.34], side: side > 0 ? [0.03, 0.4] : [0.4, 0.03], plow: [0.06, 0.09], drop: side > 0 ? [null, 0.12] : [0.12, null] }[hit])
      after(0, () => { splinters(hit === 'plow' ? 16 : 9, 0.5, 0.6); sounds.thing('board', w.force) })
      if (hit === 'trip' && !calm.matches) after(0.52, () => { sounds.thing('board', 0.7); bits.dust(8, { ...here(0, 0.12, 1.2), wide: 8, speed: 1.4, life: 0.7 }) })
    },
    move({ t, hit, side, force }, dt) {
      const fell = hit === 'trip' && !calm.matches ? clamp((t - 0.22) / 0.3) : 0
      const tips = { trip: -0.13 * soft(t / 0.05) * (1 - soft((t - 0.16) / 0.1)) + (PI / 2) * fell * fell - abs(swing(t - 0.52, 0.16, 16, 6)), plow: -0.17 * soft(t / 0.05) + swing(t, 0.05, 34, 5), drop: -0.09 * soft(t / 0.04) + swing(t, 0.06, 30, 4), side: swing(t, 0.05, 26, 4) }[hit]
      const shove = hit === 'plow' ? 0.24 * force * soft(t / 0.12) : 0, by = hit === 'side' ? side * 0.26 * force * soft(t / 0.14) : 0
      put('board', { rx: tips, z: -shove, x: by, ry: hit === 'side' ? -side * 0.3 * soft(t / 0.16) : swing(t, 0.03, 20, 4), rz: hit === 'side' ? swing(t, 0.07, 24, 4) : 0, y: hit === 'side' ? abs(swing(t, 0.05, 22, 5)) : 0 })
      put('sleepers', { z: -shove, x: by * 0.4, ry: swing(t, 0.02, 18, 5) })
      lampsMove(dt)
    },
  }

  const FLAT = 0.3, ROUND = 0.86 // half as thick, and as wide, as the drum is
  const drum = {
    begin({ hit, side, room }) {
      // away from who looks, if there is room
      const beside = (way) => (way < 0 ? room.left : room.right)
      w.way = hit === 'side' ? side : beside(-side) > 1 || beside(-side) >= beside(side) ? -side : side
      w.far = min(2, max(0, beside(w.way) - 0.1))
      w.up = { trip: 0.42, plow: 0.16, side: 0.34, drop: Infinity }[hit] // when nobody is over it any more, nor the camera
      if (w.far < 0.6 || calm.matches) w.up = Infinity
      const off = w.up < 9 ? w.up + 0.06 : null
      lamps('drum', off ? [off, off + 0.05] : hit === 'drop' ? [null, null] : [0.05, 0.3], 0.7)
      after(0, () => { splinters(8, 0.5, 0.8); sounds.thing('drum', w.force) })
      if (w.up < 9) after(w.up + 0.2, () => sounds.thing('rolls'))
      if (w.up < 9) after(w.up + 1.25, () => sounds.thing('drum', 0.4))
    },
    move({ t, hit, side, way, far, up, force }, dt) {
      const rise = soft((t - up) / 0.32), gone = soft((t - up - 0.16) / 1.05), down = soft((t - up - 1.05) / 0.35)
      const a = (PI / 2) * rise * (1 - down) + swing(t, hit === 'trip' ? -0.09 : -0.06, 17, 4) * (1 - rise) + swing(t - up - 1.4, 0.07, 26, 5)
      const shove = hit === 'plow' ? 0.3 * force * soft(t / 0.1) : 0, by = hit === 'side' ? side * 0.25 * soft(t / 0.1) : 0
      const roll = way * far * gone
      put('drum', { x: by + roll, y: ROUND * abs(sin(a)) + FLAT * abs(cos(a)) - FLAT, z: -shove, rx: a, ry: -roll / ROUND + (up < 9 ? 0 : side * 0.2 * soft(t / 0.2)) })
      lampsMove(dt)
    },
  }

  const pipe = {
    begin({ hit, side }) {
      const off = { trip: 0.3, side: 0.05, plow: 0.05, drop: Infinity }[hit]
      loosen('wheel', 'pipe', off, hit === 'side' ? [side * 1.2, 3.8, 1.8] : [-side * 1.5, 4.6, 1.1], { r: 0.05, flat: true, land: () => sounds.thing('wheel') })
      lamps('pipe', [hit === 'trip' ? 0.34 : 0.08, null], 0.8)
      w.jet = off < 9 ? off : 0.1
      w.jetX = off < 9 ? 0 : -side * 0.55
      after(0, () => { sounds.thing('pipe', w.force); bits.drops(10, { ...here(w.dx, 0.45, 0.35), up: 2.4 }) })
      after(w.jet, () => { sounds.thing('water'); bits.dust(12, { ...here(w.jetX, 0.6, 0), color: '#e8f6fb', size: 0.3, up: 2.4, speed: 0.8, life: 0.9 }) })
      after(0.1, () => { if (hit === 'trip' || hit === 'side') sounds.thing('board', 0.5) })
    },
    move({ t, hit, jet, jetX }, dt) {
      const press = t > jet && !calm.matches ? 0.006 * sin(t * 90) : 0
      put('feet')
      put('pipe', { rz: swing(t, 0.045, 62, 5) + press, y: abs(swing(t, 0.03, 50, 6)), rx: swing(t, 0.05, 40, 5) })
      const open = calm.matches ? 0 : hit === 'trip' ? 0.75 : hit === 'side' ? 0.45 : 0, swung = open * soft((t - 0.08) / 0.22) + swing(t - 0.2, open * 0.4, 11, 2.6)
      put('board', { ry: -swung, rz: -0.05 * soft(t / 0.1), z: swing(t, 0.02, 44, 5) })
      if (t < w.loose.wheel.at && !calm.matches) put('wheel', { ry: 9 * t, y: abs(swing(t, 0.03, 50, 6)) }); else flies('wheel', dt)
      if (hit === 'drop' && !calm.matches) put('wheel', { ry: 14 * (1 - exp(-t * 1.4)) })
      lampsMove(dt)
      if (t < jet) return
      const power = 1 - 0.75 * soft((t - jet - 0.5) / 0.9)
      w.spray = (w.spray ?? 0) + dt * 130 * power
      const n = Math.floor(w.spray)
      w.spray -= n
      if (n) bits.drops(n, { ...here(jetX, 0.6, 0), up: 5.4 * power, speed: 0.85, size: 0.05, color: ['#8fd3f2', '#d9f3ff', '#5fb8e0'], life: 0.8 })
      w.steam = (w.steam ?? 0) + dt * 16 * power
      if (w.steam > 1) { w.steam -= 1; bits.dust(1, { ...here(jetX, 0.9, 0), color: '#e8f6fb', size: 0.34, up: 2.2, speed: 0.5, life: 1 }); bits.bubbles(2, { ...here(jetX, 0.8, 0), wide: 2, up: 2 }) }
    },
  }

  const signal = {
    begin() {
      after(0, () => { sounds.thing('sign', w.force); bits.sparks(12, { ...here(w.dx, w.hit === 'flip' ? 1.05 : 1.5, 0.15), speed: 3 }) })
      for (let i = 0; i < 3; i++) after(0.2 + i * 0.26, () => { sounds.thing('lampOut'); bits.sparks(9, { ...here((i - 1) * 0.5, 2, 0.2), speed: 2, up: 1.4, size: 0.07 }) })
    },
    move({ t, hit, side, force }) {
      const far = { flip: 0.4 * force, splat: 0.05, side: 0.12 }[hit]
      const rx = hit === 'splat' ? 0.045 * soft(t / 0.03) * (1 - soft((t - 0.5) / 0.3)) + swing(t - 0.55, 0.1, 5, 1.6) + swing(t, 0.02, 60, 9) : swing(t, far, 5.4, 1.5)
      put('frame', { rz: (hit === 'side' ? side : 0.4) * swing(t, 0.03, 21, 3), rx: swing(t, 0.018, 26, 4) })
      put('board', { rx, rz: hit === 'side' ? side * swing(t, 0.17, 6.5, 1.5) : swing(t, 0.035, 9, 2), ry: swing(t, 0.05, 8, 2) })
      for (let i = 0; i < 3; i++) { follow(`lamp${i}`, 'board'); const off = 0.2 + i * 0.26; glow(`lamp${i}`, t > off + 0.1 ? 0.03 : t > off && sin(t * 90) > 0 && !calm.matches ? 0.1 : 1) }
    },
  }

  const cloth = {
    begin({ hit, side }) {
      w.hx = hit === 'side' ? -side * 0.8 : w.dx
      w.hy = hit === 'splat' ? clamp(w.high + 1.15, 1.25, 1.95) : 1.2
      after(0, () => sounds.thing('cloth', w.force))
      ;[0.15, 0.27, 0.4].forEach((at, i) => {
        const [x, at0] = SPOTS[i], z = sign(x) === side && at0 > 0 ? -1 : at0, [px, , pz] = w.parts[`tin${i}`].turns, takes = 0.6
        loosen(`tin${i}`, 'frame', at, [(x - px) / takes, 0.4, (z - pz) / takes], { r: 0.11, land: (o) => {
          sounds.thing('tin', 0.8 + i * 0.15)
          w[`spot${i}`] = w.t
          w[`away${i}`] = z - at0
          w.parts[`spot${i}`].mesh.visible = true
          bits.drops(20, { x: w.x + x, y: 0.15, z: w.z + z, color: TINS[i], size: 0.055, up: 2.8, speed: 1.6, life: 0.7 })
          o.vx *= 0.7; o.vz += 0.5
        } })
        after(at + 0.08, () => bits.drops(6, { x: w.x + px, y: 2.2, z: w.z + pz, color: TINS[i], up: 0.6, speed: 0.6 }))
      })
    },
    move({ t, hit, side, hx, hy, force }, dt) {
      put('frame', { rz: swing(t, 0.014, 24, 3), rx: swing(t, 0.012, 30, 4) })
      put('cloth')
      // It bulges round the head, closes from both sides, and one corner lets go.
      const at = soft(t / 0.05), full = at * (1 - 0.75 * soft((t - 0.35) / 0.5)), wraps = calm.matches ? 0 : hit === 'splat' ? 0.34 * full : 0.12 * full
      const kick = hit === 'splat' ? swing(t - 0.4, 0.2, 5, 1.6) : swing(t, 0.62 * force, 5, 1.4), drop = calm.matches ? 0 : soft((t - 0.45) / 0.55), e = -side, wave = calm.matches ? 0 : 0.035 * exp(-t * 0.9) * at
      bent('cloth', (x, y, z, o) => {
        const k = clamp((y - 0.98) / 1.2), low = 1 - k, near = bell(x - hx, 0.36) * bell(y - hy, 0.42), beside = bell(abs(x - hx) - 0.62, 0.2) * bell(y - hy, 0.55)
        const u = clamp((x * e + 0.88) / 1.76), hangs = drop * u * u
        o[0] = x - (x - hx) * beside * wraps * 0.7 - e * hangs * 0.4
        o[1] = max(0.12, y + low * abs(kick) * 0.35 - hangs * (0.85 + 0.15 * sin(t * 6)))
        o[2] = z - near * 0.5 * full + beside * wraps - low * kick + wave * sin(t * 19 + x * 5 + y * 6) + hangs * 0.16 * sin(x * 7 + t * 3)
      })
      for (let i = 0; i < 3; i++) {
        flies(`tin${i}`, dt)
        const since = w[`spot${i}`]
        if (since !== undefined) put(`spot${i}`, { z: w[`away${i}`], s: 0.25 + 0.75 * (1 - exp(-(t - since) * 7)) })
      }
    },
  }

  const duct = {
    begin({ hit, side }) {
      w.hx = hit === 'side' ? -side * 0.72 : w.dx
      w.hy = hit === 'splat' ? clamp(w.high + 0.95, 1.25, 1.6) : 1.14
      after(0, () => { sounds.thing('duct', w.force); for (const x of [-0.9, 0.9]) bits.dust(9, { ...here(x, 1.4, 0.4), color: '#d9d2c4', size: 0.26, speed: 1.6, up: 0.6, tall: 0.8, life: 0.9 }) })
      after(0.14, () => bits.dust(16, { ...here(0, 1.05, 0.3), color: '#cfc7b8', wide: 8, size: 0.22, speed: 0.5, up: 0.1, fall: 2.4, life: 1 }))
      after(0.5, () => bits.dust(7, { ...here(w.hx, 1, 0.4), color: '#cfc7b8', wide: 4, size: 0.18, speed: 0.4, up: 0, fall: 2.4, life: 1 }))
    },
    move({ t, hit, side, hx, hy, force }) {
      const how = { rx: swing(t, hit === 'splat' ? 0.006 : 0.022, 9, 1.6), rz: (hit === 'side' ? side * 2.4 : 0.5) * swing(t, 0.012, 13, 2), y: swing(t, 0.014, 70, 5) }
      put('duct', how)
      put('board', how)
      if (w.dented) return
      w.dented = t > 0.06
      const deep = 0.2 * min(1.05, force) * soft(t / 0.05), wide = hit === 'splat' ? 0.34 : 0.27
      bent('board', (x, y, z, o) => {
        if (z < 0.5) return
        const d = Math.hypot(x - hx, (y - hy) * 1.15)
        o[2] = z - deep * bell(d, wide) * (1 + 0.12 * cos(d * 26)) + deep * 0.16 * bell(d - wide * 1.75, 0.09)
      }, 0.5)
    },
  }
  const ACTS = [[barrier, drum, pipe], [signal, cloth, duct]]

  const show = (parts, on) => { for (const [name, { mesh }] of Object.entries(parts)) { mesh.visible = on && !/spot/.test(name); mesh.count = 1 } }
  return {
    get on() { return !!w },
    hit(how) {
      const parts = pieces[how.kind][how.where]
      w = { ...how, t: 0, z: 0, parts, act: ACTS[how.kind][how.where], cues: [], loose: {}, glow: {}, at: Object.fromEntries(Object.keys(parts).map((name) => [name, new Matrix4()])) }
      show(parts, true)
      w.act.begin(w)
    },
    update(dt, z) {
      if (!w) return
      w.t += dt
      w.z = z
      for (const cue of w.cues) if (cue[0] <= w.t && cue[1]) { cue[1](); cue[1] = null }
      w.act.move(w, dt)
      for (const [name, { mesh }] of Object.entries(w.parts)) {
        mesh.setMatrixAt(0, m.makeTranslation(w.x, 0, z).multiply(w.at[name]))
        mesh.instanceMatrix.needsUpdate = true
      }
    },
    /** Every piece in front of the camera, before the first run. */
    show(on) { for (const parts of pieces.flat()) for (const { mesh } of Object.values(parts)) { if (on) mesh.setMatrixAt(0, m.makeTranslation(0, 0, -4)); mesh.count = 1; mesh.visible = on; mesh.instanceMatrix.needsUpdate = true } },
    clear() {
      if (!w) return
      show(w.parts, false)
      for (const [name, { mesh, still, lit }] of Object.entries(w.parts)) {
        if (name in w.glow) glow(name, 1)
        if (name !== 'cloth' && name !== 'board') continue
        const { position, normal } = mesh.geometry.attributes
        position.array.set(still)
        normal.array.set(lit)
        position.needsUpdate = normal.needsUpdate = true
      }
      w = null
    },
  }
}

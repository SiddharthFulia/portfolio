// The picture of a match and the hand of the player: from live.frame() to ribbons,
// lights and scraps of silk, and from pointer, keys or finger to a direction.
import { Color, DoubleSide, DynamicDrawUsage, InstancedMesh, MeshStandardMaterial, Object3D, Plane, PlaneGeometry, Raycaster, Vector2, Vector3 } from 'three'
import makeStage from '../../../arcade/runner/stage'
import { TPS } from '../../shared/protocol.js'
import { POINTS, RUSH, fresh, radius as radiusFor, thick } from '../../shared/games/ribbon-arena.js'
import makeRibbon from './ribbon'
import buildStage, { makeLights } from './stage'
import * as sounds from './sounds'

const FLYING = 64, SCRAPS = 220, REACH = 2.45
const LIGHT = [null, { size: 1.7, color: new Color('#ffc56b') }, { size: 2.2, color: new Color('#ff8fa8') }, { size: 5, color: new Color('#fff0c4'), big: 1 }]
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const mix = (a, b, k) => a + (b - a) * k
const turnTo = (a, b, k) => a + (((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k

export default function makeScene(canvas, { live, me, labels, onHud, onLost }) {
  const { seats } = live, radius = radiusFor(seats)
  const stage = makeStage(canvas, { fov: 40, near: 1, far: 600, onFrame: frame, onLost })
  if (!stage) return null
  const { scene, camera } = stage, place = buildStage(stage, radius)
  const ribbons = Array.from({ length: seats }, (_, i) => makeRibbon(i))
  ribbons.forEach((r) => scene.add(r.mesh))

  const line = new Float32Array((POINTS + 4) * 2)
  const heads = ribbons.map((r) => ({ x: 0, y: 0, a: 0, on: false, len: 0, falls: -1, points: 0, caught: -1, color: r.color }))
  let lights = null, slots = [], flying = [], row = 0, rowAt = 0
  const scraps = new InstancedMesh(new PlaneGeometry(0.62, 0.34), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.4 }), SCRAPS)
  scraps.instanceMatrix.setUsage(DynamicDrawUsage)
  scraps.frustumCulled = false
  const bits = Array.from({ length: SCRAPS }, () => ({ life: 0 })), dummy = new Object3D()
  dummy.scale.setScalar(0); dummy.updateMatrix()
  for (let i = 0; i < SCRAPS; i++) { scraps.setMatrixAt(i, dummy.matrix); scraps.setColorAt(i, heads[0].color) }
  scene.add(scraps)
  let nextBit = 0, anyBits = false

  // ── the player's hand ──
  const keys = new Set(), pointer = new Vector2(0, 0.4), ray = new Raycaster(), ground = new Plane(new Vector3(0, 1, 0), -0.5), hit = new Vector3()
  let wish = 0, rush = false, by = 'mouse', stick = null, aim = { x: 0, y: 0 }
  const KEYS = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }
  const isRush = (code) => code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight'
  const onKey = (e) => {
    if (e.target.closest?.('input, textarea, [role=dialog]') || e.ctrlKey || e.metaKey) return
    if (!KEYS[e.code] && !isRush(e.code)) return
    e.preventDefault()
    if (e.type === 'keydown') { keys.add(e.code); if (KEYS[e.code]) by = 'keys' } else keys.delete(e.code)
  }
  const place2 = (e) => { const b = canvas.getBoundingClientRect(); pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2) }
  const onDown = (e) => {
    if (e.pointerType === 'mouse') { rush = e.button === 0; by = 'mouse'; place2(e); return }
    if (stick) { rush = true; return }
    by = 'finger'
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY }
    canvas.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e) => {
    if (e.pointerType === 'mouse') { if (by !== 'keys' || Math.abs(e.movementX) + Math.abs(e.movementY) > 3) by = 'mouse'; place2(e); return }
    if (stick?.id !== e.pointerId) return
    const dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy)
    if (d > 9) wish = Math.atan2(dy, dx)
    if (d > 46) { stick.x = e.clientX - (dx / d) * 46; stick.y = e.clientY - (dy / d) * 46 }
  }
  const onUp = (e) => { if (e.pointerType === 'mouse' || stick?.id !== e.pointerId) rush = false; if (stick?.id === e.pointerId) stick = null }
  const letGo = () => { keys.clear(); rush = false; stick = null }
  const hand = [[window, 'keydown', onKey], [window, 'keyup', onKey], [window, 'blur', letGo], [canvas, 'pointerdown', onDown], [canvas, 'pointermove', onMove], [canvas, 'pointerup', onUp], [canvas, 'pointercancel', onUp]]
  if (me >= 0) hand.forEach(([on, name, f]) => on.addEventListener(name, f))

  function steer(head) {
    if (by === 'keys') {
      let x = 0, y = 0
      for (const k of keys) if (KEYS[k]) { x += KEYS[k][0]; y += KEYS[k][1] }
      if (x || y) wish = Math.atan2(y, x)
    } else if (by === 'mouse') {
      ray.setFromCamera(pointer, camera)
      if (ray.ray.intersectPlane(ground, hit)) { const dx = hit.x - head.x, dy = hit.z - head.y; if (dx * dx + dy * dy > 0.5) wish = Math.atan2(dy, dx) }
    }
    live.input = { a: wish, b: rush || [...keys].some(isRush) ? RUSH : 0 }
  }

  // ── what happens ──
  const silk = sounds.silk()
  function tear(head, now) {
    const many = calm.matches ? 12 : Math.min(70, 14 + head.len)
    for (let k = 0; k < many; k++) {
      const b = bits[nextBit], i = Math.min(head.trail.length / 2 - 1, Math.floor((k / many) * (head.trail.length / 2)))
      nextBit = (nextBit + 1) % SCRAPS
      Object.assign(b, { life: 1, x: head.trail[i * 2], z: head.trail[i * 2 + 1], y: 0.7, vx: (Math.random() - 0.5) * 7, vz: (Math.random() - 0.5) * 7, vy: 3 + Math.random() * 6, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 11 })
      scraps.setColorAt(nextBit === 0 ? SCRAPS - 1 : nextBit - 1, head.color)
    }
    scraps.instanceColor.needsUpdate = true
    anyBits = true
    head.tornAt = now
  }
  function moveBits(dt) {
    if (!anyBits) return
    anyBits = false
    bits.forEach((b, i) => {
      if (b.life <= 0) return
      b.life -= dt * 0.75
      b.vy -= 13 * dt; b.vx *= 1 - dt * 2; b.vz *= 1 - dt * 2
      if (b.vy < -1.6) b.vy = -1.6
      b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(0.05, b.y + b.vy * dt); b.turn += b.spin * dt * (b.y > 0.06 ? 1 : 0)
      dummy.position.set(b.x, b.y, b.z)
      dummy.rotation.set(b.y > 0.06 ? b.turn : -Math.PI / 2, b.turn * 0.7, b.turn * 0.4)
      dummy.scale.setScalar(Math.max(0, Math.min(1, b.life * 2.4)))
      dummy.updateMatrix()
      scraps.setMatrixAt(i, dummy.matrix)
      anyBits = true
    })
    scraps.instanceMatrix.needsUpdate = true
  }
  const nearest = (x, y) => {
    let best = null, d = 16
    for (const h of heads) if (h.on) { const e = (h.x - x) ** 2 + (h.y - y) ** 2; if (e < d) { d = e; best = h } }
    return best
  }

  const dots = () => stage.size.h * stage.size.ratio * 1.37 // pixels of a light one unit wide, one unit away

  function showLights(list, now, t) {
    const many = list.length / 3
    if (!lights) {
      lights = makeLights(many + FLYING + seats)
      scene.add(lights.points)
      slots = Array.from({ length: many }, () => ({ kind: 0, x: 0, y: 0, since: -9, gone: -9 }))
    }
    lights.uniforms.uTime.value = t
    lights.uniforms.uPixels.value = dots()
    const own = me >= 0 && heads[me].on ? heads[me] : null
    for (let i = 0; i < many; i++) {
      const s = slots[i], kind = list[i * 3], x = list[i * 3 + 1], y = list[i * 3 + 2]
      if (kind !== s.kind || Math.abs(x - s.x) > 0.4 || Math.abs(y - s.y) > 0.4) {
        if (s.kind && t - s.gone > 0.7) flyTo(s, nearest(s.x, s.y), t)
        Object.assign(s, { kind, x, y, since: t, gone: -9 })
      }
      // Our own ones are taken at once, the server's word comes a moment later.
      if (own && kind && t - s.gone > 0.7 && (x - own.x) ** 2 + (y - own.y) ** 2 < REACH * REACH) {
        s.gone = t
        flyTo(s, own, t)
        if (kind === 3) sounds.feast(); else { row = t - rowAt < 0.9 ? row + 1 : 0; rowAt = t; sounds.eat(Math.min(row, 15)) }
      }
      const look = kind && t - s.gone > 0.7 ? LIGHT[kind] : null
      lights.set(i, x, 0.55, y, look ? look.size * Math.min(1, (t - s.since) * 3 + 0.05) : 0, look?.color ?? LIGHT[1].color, look?.big)
    }
    for (let i = 0; i < FLYING; i++) {
      const p = flying[i], k = p ? (t - p.at) / 0.17 : 1
      if (k >= 1 || !p.to.on) { lights.set(many + i, 0, -5, 0, 0, LIGHT[1].color); continue }
      const e = k * k
      lights.set(many + i, mix(p.x, p.to.x, e), 0.55 + Math.sin(k * 3) * 0.7, mix(p.y, p.to.y, e), p.size * (1 - e * 0.6), p.color)
    }
    heads.forEach((h, i) => lights.set(many + FLYING + i, h.x, 0.75, h.y, h.on ? 3.4 + (h.rush ? 1.6 : 0) : 0, h.color))
    lights.done()
  }
  let nextFlying = 0
  function flyTo(s, to, t) {
    if (!to || !s.kind) return
    flying[nextFlying] = { x: s.x, y: s.y, to, at: t, size: LIGHT[s.kind].size, color: LIGHT[s.kind].color }
    nextFlying = (nextFlying + 1) % FLYING
  }

  // ── one picture ──
  const eye = { x: 0, y: 0, d: radius * 2.4, shake: 0 }, at = new Vector3()
  let hudAt = 0, lastSecond = 99, begun = false

  function showRibbon(i, q, r, k, off, t, now) {
    const h = heads[i], shown = k < 1 ? q : r
    if (h.falls >= 0 && shown.falls !== h.falls && h.on) {
      tear(h, t)
      if (i === me) { sounds.fallen(); eye.shake = 1 } else sounds.torn(Math.max(0.25, 1 - Math.hypot(h.x - eye.x, h.y - eye.y) / 30))
      if (shown.by < seats) place.cheer(heads[shown.by].color)
    }
    if (h.caught >= 0 && shown.caught !== h.caught && i === me) { sounds.caught(); onHud({ plus: 10 }) }
    const was = h.on
    h.falls = shown.falls; h.caught = shown.caught; h.points = r.points; h.on = !!shown.on; h.rush = shown.rush
    ribbons[i].mesh.visible = h.on
    if (!h.on) return
    if (!was && i === me && begun) sounds.again()
    const same = q.on && r.on && q.falls === r.falls, a = same ? q : shown
    h.x = mix(a.x, shown === q ? r.x : shown.x, same ? k : 0) + (off?.[0] || 0)
    h.y = mix(a.y, shown === q ? r.y : shown.y, same ? k : 0) + (off?.[1] || 0)
    h.a = turnTo(a.a, same ? r.a : a.a, k)
    h.len = same ? mix(q.len, r.len, k) : a.len
    let n = 0
    const add = (x, y) => { if (n && Math.hypot(line[n * 2 - 2] - x, line[n * 2 - 1] - y) < 0.14) return; line[n * 2] = x; line[n * 2 + 1] = y; n++ }
    add(h.x, h.y)
    if (same) add(a.x, a.y)
    for (let p = 0; p < a.c; p++) { const j = (a.h - p + POINTS) % POINTS; add(a.px[j], a.py[j]) }
    if (n < 2) add(h.x - Math.cos(h.a) * 0.3, h.y - Math.sin(h.a) * 0.3)
    h.trail = line.slice(0, n * 2)
    ribbons[i].lay(line, n, h.len, thick(h.len), t, { calm: !!a.calm, rush: a.rush, fresh: fresh(a.rush) })
  }

  function frame(dt, now) {
    const f = live.frame(now), t = now / 1000
    if (!f) return
    for (let i = 0; i < seats; i++) {
      if (i === me && f.mine) showRibbon(i, f.was.ribbons[i], f.mine.ribbons[i], f.j, f.off, t, now)
      else showRibbon(i, f.past.ribbons[i], f.next.ribbons[i], f.k, null, t, now)
    }
    showLights((f.k < 1 ? f.past : f.next).lights, now, t)
    moveBits(dt)

    const left = Math.max(0, ((f.next.end - f.next.n) & 0xffff) / TPS), own = me >= 0 ? heads[me] : null, { w, h } = stage.size, tall = Math.max(1, Math.min(1.75, (h / w) * 1.05))
    let tx = 0, ty = 0, far = Math.max(radius * 3, (radius * 3.1 * h) / w)
    if (own) {
      steer(own)
      tx = own.x + Math.cos(own.a) * 2.2; ty = own.y + Math.sin(own.a) * 2.2
      far = (25 + own.len * 0.2 + (own.rush ? 2 : 0)) * tall
      if (!own.on) far *= 1.12
      // At the rail there is nothing to see behind it: the picture stays a little further in.
      const out = Math.hypot(tx, ty), near = Math.max(0, Math.min(1, (out - radius + far * 0.36) / (far * 0.36))), pull = 1 - (near * near * (3 - 2 * near) * far * 0.17) / Math.max(out, 1)
      tx *= pull; ty *= pull
      silk.to(own.on && own.rush && left > 0 ? 0.05 : 0)
    }
    const first = !begun && f.step < 2, ease = first && eye.d > far + 1 ? 1 - Math.exp(-dt * 1.6) : 1 - Math.exp(-dt * (own?.on ? 5 : 2))
    eye.x += (tx - eye.x) * ease; eye.y += (ty - eye.y) * ease; eye.d += (far - eye.d) * (1 - Math.exp(-dt * 1.8))
    eye.shake = Math.max(0, eye.shake - dt * 2.4)
    const s = calm.matches ? 0 : eye.shake * eye.shake * 0.7
    camera.position.set(eye.x + Math.sin(t * 61) * s, eye.d * 0.9, eye.y + eye.d * 0.44 + Math.cos(t * 53) * s)
    camera.lookAt(eye.x, 0, eye.y)
    place.update(dt, t, eye.x, eye.y, dots())

    heads.forEach((o, i) => {
      const el = labels[i]
      if (!el) return
      at.set(o.x, 1.4, o.y).project(camera)
      const visible = o.on && i !== me && Math.abs(at.x) < 1.1 && Math.abs(at.y) < 1.1
      el.style.opacity = visible ? 1 : 0
      if (visible) el.style.transform = `translate(-50%, -100%) translate(${((at.x + 1) / 2) * w}px, ${((1 - at.y) / 2) * h - 16}px)`
    })

    if (!begun && f.step >= 1) { begun = true; sounds.start() }
    const second = Math.ceil(left)
    if (begun && second < lastSecond && second <= 5 && second > 0) sounds.last()
    lastSecond = second
    if (now - hudAt > 160) {
      hudAt = now
      onHud({ left, list: heads.map((o, seat) => ({ seat, points: o.points, on: o.on })).sort((a, b) => b.points - a.points), out: begun && own && !own.on })
    }
  }

  stage.start()
  return {
    rush: (on) => { rush = on },
    dispose() {
      hand.forEach(([on, name, f]) => on.removeEventListener(name, f))
      silk.stop()
      ribbons.forEach((r) => r.dispose())
      stage.dispose()
    },
  }
}

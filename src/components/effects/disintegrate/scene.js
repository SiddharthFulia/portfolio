// The WebGL side: one canvas, one shader, two Points (one per change) that
// share their buffers. Everything here runs only while the hero is on screen.
import {
  BufferAttribute, BufferGeometry, Group, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderer,
} from 'three'
import { GUSTS, fragmentShader, vertexShader } from './shaders'
import { LIGHT } from './noise'
import { SATURN_GLOBE } from './shapes'
import palette from './palette'

const FOV = 24
const DIST = 6
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (dt, rate) => 1 - Math.exp(-dt * rate)

// Hero progress 0..1: change one runs over CHANGE[0], change two over CHANGE[1];
// in between the middle body rests.
export const CHANGE = [[0.03, 0.44], [0.56, 0.96]]
const within = (q, [a, b]) => clamp((q - a) / (b - a))

export default function createScene({ host, focus, grains, dprCap, readScroll, isWide, onProgress, onGathered, onLost }) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'high-performance' })
  const canvas = renderer.domElement
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'
  host.appendChild(canvas)

  const scene = new Scene()
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 20)
  camera.position.z = DIST
  const group = new Group()
  scene.add(group)

  const u = {
    uSecond: { value: 0 }, uLead: { value: 0 }, uTrail: { value: 0 }, uIntro: { value: 0 }, uTime: { value: 0 }, uSpeed: { value: 0 },
    uSize: { value: 1 }, uWind: { value: new Vector3() }, uLight: { value: new Vector3(...LIGHT) }, uGlobe: { value: new Vector2() },
    uClear: { value: new Vector4(-9, -8, -9, -8) }, uGustR: { value: 1 },
    uGust: { value: Array.from({ length: GUSTS }, () => new Vector4(99, 99, 0, 0)) },
    uLit: { value: new Vector3() }, uDark: { value: new Vector3() }, uWarm: { value: new Vector3() }, uHot: { value: new Vector3() }, uEmber: { value: new Vector3() },
  }
  const material = new ShaderMaterial({ uniforms: u, vertexShader, fragmentShader })

  const recolor = () => {
    const c = palette()
    u.uLit.value.set(...c.lit); u.uDark.value.set(...c.dark); u.uWarm.value.set(...c.warm); u.uHot.value.set(...c.hot); u.uEmber.value.set(...c.ember)
  }
  recolor()

  const seed = new BufferAttribute(grains.seed, 4, true)
  const bodies = grains.bodies.map((b) => ({
    pos: new BufferAttribute(b.pos, 3), nrm: new BufferAttribute(b.nrm, 4, true), meta: new BufferAttribute(b.meta, 4, true),
  }))
  const changes = [0, 1].map((i) => {
    const g = new BufferGeometry()
    const [a, b] = [bodies[i], bodies[i + 1]]
    g.setAttribute('position', a.pos); g.setAttribute('aTo', b.pos)
    g.setAttribute('aNormalFrom', a.nrm); g.setAttribute('aNormalTo', b.nrm)
    g.setAttribute('aMetaFrom', a.meta); g.setAttribute('aMetaTo', b.meta)
    g.setAttribute('aSeed', seed)
    const points = new Points(g, material)
    points.frustumCulled = false
    points.visible = i === 0
    group.add(points)
    return points
  })
  const winds = [new Vector3(0.75, 0.42, 0.35), new Vector3(-0.5, 0.62, 0.45)]
  const globes = [[0, SATURN_GLOBE], [SATURN_GLOBE, 0]]

  /* ── Layout: put the body in the middle of the focus box ── */
  let W = 0, H = 0, unit = 1, dpr = 1, share = 1
  const centre = { x: 0, y: 0 }
  const layout = () => {
    const box = host.getBoundingClientRect(), f = focus.getBoundingClientRect()
    if (!box.width || !box.height) return
    W = box.width; H = box.height
    dpr = Math.min(window.devicePixelRatio || 1, dprCap)
    renderer.setPixelRatio(dpr)
    renderer.setSize(W, H, false)
    centre.x = f.left - box.left + f.width / 2
    centre.y = f.top - box.top + f.height / 2
    unit = H / (2 * DIST * Math.tan((FOV * Math.PI) / 360)) // CSS px per world unit
    const radius = Math.min(f.width / 2.55, f.height / 2.1, 270)
    group.scale.setScalar(radius / unit)
    camera.aspect = W / H
    camera.setViewOffset(W, H, W / 2 - centre.x, H / 2 - centre.y, W, H)
    u.uSize.value = Math.max(radius * 0.0168, 1.5) * Math.sqrt(66000 / (grains.n * share)) * dpr * DIST
    u.uGustR.value = 1 / (radius * 0.3 / unit) ** 2
    // Dust thins out before it reaches the text (wide) or the block's edges.
    const x = (px) => ((px - box.left) / W) * 2 - 1
    if (isWide()) u.uClear.value.set(x(f.left - 40), x(f.left + 80), -1, -0.9)
    else u.uClear.value.set(-9, -8, 0, 0.16)
  }
  layout()

  /* ── Pointer: strokes leave gusts that swell fast and die in about a second ── */
  const gusts = Array.from({ length: GUSTS }, () => ({ x: 99, y: 99, vx: 0, vy: 0, age: 9 }))
  const mouse = { x: 0, y: 0, px: 0, py: 0, seen: false, moved: false, wait: 0, slot: 0, tiltX: 0, tiltY: 0 }
  const onMove = (e) => {
    if (e.pointerType === 'touch') return
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.moved = true
  }
  const stroke = (dt, box) => {
    mouse.wait -= dt
    if (mouse.moved && mouse.wait <= 0) {
      const s = group.scale.x
      const vx = (mouse.x - mouse.px) / unit, vy = -(mouse.y - mouse.py) / unit
      const len = Math.hypot(vx, vy)
      if (mouse.seen && len > 0.004) {
        const k = Math.min(1, (0.42 * s) / len) * 0.85
        Object.assign(gusts[mouse.slot], {
          x: (mouse.x - box.left - centre.x) / unit, y: -(mouse.y - box.top - centre.y) / unit, vx: vx * k, vy: vy * k, age: 0,
        })
        mouse.slot = (mouse.slot + 1) % GUSTS
      }
      mouse.px = mouse.x; mouse.py = mouse.y; mouse.seen = true; mouse.moved = false; mouse.wait = 0.045
    }
    gusts.forEach((g, i) => {
      g.age += dt
      const k = g.age > 3 ? 0 : (1 - Math.exp(-g.age * 13)) * Math.exp(-g.age * 2.3)
      u.uGust.value[i].set(g.x, g.y, g.vx * k, g.vy * k)
    })
  }

  /* ── Progress: a quick lead and a slow trail give the dust its weight ── */
  let lead = 0, trail = 0, speed = 0, stage = 0, first = true, reported = -1
  const chase = (now, to, dt, rate, max) => {
    const step = clamp((to - now) * ease(dt, rate), -max * dt, max * dt)
    return Math.abs(to - now) < 0.0004 ? to : now + step
  }
  const advance = (dt) => {
    let target = clamp(readScroll())
    if (first) { lead = trail = target; stage = target > 0.5 ? 1 : 0; first = false }
    // A change must finish before the next begins, even after a hard flick.
    if (stage === 0) target = Math.min(target, 0.52)
    else target = Math.max(target, 0.48)
    const before = lead
    lead = chase(lead, target, dt, 9, 0.62)
    trail = chase(trail, lead, dt, 2.6, 0.5)
    if (stage === 0 && lead > 0.5 && trail > CHANGE[0][1]) stage = 1
    else if (stage === 1 && lead < 0.5 && trail < CHANGE[1][0]) stage = 0
    speed += (clamp(Math.abs(lead - before) / Math.max(dt, 0.001) / 0.3) - speed) * ease(dt, 5)

    changes[0].visible = stage === 0; changes[1].visible = stage === 1
    u.uSecond.value = stage
    u.uLead.value = within(lead, CHANGE[stage]); u.uTrail.value = within(trail, CHANGE[stage])
    u.uSpeed.value = speed
    u.uWind.value.copy(winds[stage]); u.uGlobe.value.set(...globes[stage])
    if (Math.abs(lead - reported) > 0.0005) { reported = lead; onProgress(lead) }
  }

  /* ── Slow machines: fewer grains first, then fewer pixels ── */
  let slow = 0, count = 0
  const watch = (dt) => {
    if (++count < 30) return
    slow = dt > 0.024 ? slow + dt : Math.max(0, slow - dt * 2)
    if (slow < 1.5) return
    slow = 0; count = 0
    if (share > 0.5) { share *= 0.62; changes.forEach((c) => c.geometry.setDrawRange(0, Math.floor(grains.n * share))) }
    else if (dprCap > 1) dprCap = 1
    else return
    layout()
  }

  let raf = 0, last = 0, time = 0
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    if (now - last < 6) return // 165 fps is plenty on very fast displays
    const gap = (now - last) / 1000
    last = now
    const dt = Math.min(gap, 0.05)
    time += dt
    const box = host.getBoundingClientRect()
    advance(dt)
    stroke(dt, box)
    watch(gap)
    u.uTime.value = time
    if (u.uIntro.value < 1) {
      u.uIntro.value = Math.min(1, u.uIntro.value + dt / 2.1)
      if (u.uIntro.value === 1) onGathered()
    }
    const mx = mouse.seen ? clamp((mouse.x - box.left - centre.x) / W, -1, 1) : 0
    const my = mouse.seen ? clamp((mouse.y - box.top - centre.y) / H, -1, 1) : 0
    mouse.tiltX += (my * 0.16 - mouse.tiltX) * ease(dt, 3)
    mouse.tiltY += (mx * 0.24 - mouse.tiltY) * ease(dt, 3)
    group.rotation.y = Math.sin(time * 0.24) * 0.16 + mouse.tiltY + (lead - 0.5) * 0.3
    group.rotation.x = Math.sin(time * 0.17) * 0.05 + mouse.tiltX
    renderer.render(scene, camera)
  }
  const setRunning = (on) => {
    if (on && !raf) { last = performance.now(); count = 0; raf = requestAnimationFrame(frame) }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0 }
  }

  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('themechange', recolor)
  canvas.addEventListener('webglcontextlost', onLost)

  return {
    layout,
    setRunning,
    dispose() {
      setRunning(false)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('themechange', recolor)
      canvas.removeEventListener('webglcontextlost', onLost)
      changes.forEach((c) => c.geometry.dispose())
      material.dispose(); renderer.dispose(); renderer.forceContextLoss()
      canvas.remove()
    },
  }
}

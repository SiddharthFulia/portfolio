// A table with a lamp over it, stools around and the game in the middle: how a
// room looks in the lobby, while everybody gathers, and nowhere else.
//
//   const t = makeTable({ game, seats, day, cheap })
//   t.seat([{ name, look, bot, ready, here } | null, …])
//   t.react(seat, 'wave')      t.spots(aspect) -> [{ x, y, brow, half, foot }] for the names: headAt.js
//   t.light(1)                 how bright the lamp burns, 0..1
//   t.scene, t.camera, t.ready, t.update, t.fit, t.dispose for studio.js
//
// The background is left out: the page shows through, a room by night or by day.
import {
  AdditiveBlending, CanvasTexture, CircleGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, PerspectiveCamera, PlaneGeometry, Scene, SpotLight, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector2, Vector3,
} from 'three'
import makeAvatar from '../characters/avatar'
import headAt from './headAt'
import mini from './minis'
import { PLAIN, shine } from './studio'

const { sin, cos, PI, max, min, atan2, abs } = Math
const SEAT = 0.5, TOP = 0.62 // heights
const RUGS = { 'glass-hockey': ['#1d5570', '#3fb4d6', '#ffb340'], 'thin-floor': ['#17606e', '#4fc0ba', '#f0bd78'], 'ribbon-arena': ['#5c1f33', '#c9804a', '#ffc45a'], chess: ['#6b3a26', '#d9995c', '#f3dcb0'], 'connect-four': ['#23479c', '#5a88f0', '#ffc53d'], reversi: ['#14614a', '#3fb58c', '#f3ecd8'], checkers: ['#7d2b30', '#e0685a', '#f5d6a0'], 'chinese-checkers': ['#1c2a6e', '#4a6fe0', '#ffc95c'], 'nine-mens-morris': ['#4a3370', '#8f78c8', '#ffd98a'], 'wet-paint': ['#3a3a52', '#f0683c', '#e9dcc0'], 'tin-tanks': ['#5d4a2a', '#d9a95a', '#d8483a'], 'row-rush': ['#5a2440', '#dd6388', '#ffd9a0'], 'marigold-mile': ['#8a3a24', '#e9a24c', '#5fb0a6'] }
const known = new Map()
const once = (key, make) => { if (!known.has(key)) known.set(key, make()); return known.get(key) }
const lathe = (points, n = 48) => new LatheGeometry(points.map(([r, y]) => new Vector2(r, y)), n)
const mesh = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; return o }

const drawn = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d', PLAIN), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t }
const wood = () => once('wood', () => drawn(512, 512, (g, w) => {
  g.fillStyle = '#8a5230'
  g.fillRect(0, 0, w, w)
  for (let p = 0; p < 6; p++) { // six boards
    g.fillStyle = ['#8f5632', '#7f4a2a', '#985d37', '#86502f', '#935a34', '#7b4728'][p]
    g.fillRect(0, p * 86, w, 86)
    for (let i = 0; i < 46; i++) {
      const y = p * 86 + ((i * 53.7 + p * 31) % 84), bend = sin(i * 1.7 + p) * 5
      g.strokeStyle = i % 3 ? '#5a311a26' : '#d9a06a22'
      g.lineWidth = 0.8 + (i % 4) * 0.5
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + bend, w * 0.6, y - bend, w, y + bend * 0.4); g.stroke()
    }
    g.fillStyle = '#3c1f1080'
    g.fillRect(0, p * 86, w, 1.6)
  }
}))
const rug = (game) => once(`rug ${game}`, () => drawn(1024, 1024, (g, w) => {
  const [deep, mid, thin] = RUGS[game] ?? RUGS.chess, r = w / 2
  const ring = (k, color) => { g.fillStyle = color; g.beginPath(); g.arc(r, r, r * k, 0, 7); g.fill() }
  ring(1, thin); ring(0.975, deep); ring(0.9, mid); ring(0.875, deep); ring(0.7, thin); ring(0.69, mid); ring(0.62, deep)
  g.fillStyle = thin
  for (let i = 0; i < 44; i++) { const a = (i / 44) * PI * 2; g.save(); g.translate(r + cos(a) * r * 0.79, r + sin(a) * r * 0.79); g.rotate(a); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(-30, 0); g.lineTo(0, -15); g.lineTo(30, 0); g.lineTo(0, 15); g.fill(); g.restore() }
  g.globalCompositeOperation = 'source-atop'
  for (let k = 0; k < 150; k++) { g.strokeStyle = k % 2 ? '#0000001c' : '#ffffff12'; g.lineWidth = 2; g.beginPath(); g.arc(r, r, (k / 150) * r, 0, 7); g.stroke() } // the weave
}))
const pool = () => once('pool', () => drawn(256, 256, (g) => { const f = g.createRadialGradient(128, 128, 0, 128, 128, 128); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.45, 'rgba(255,255,255,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 256, 256) }))
const beam = () => once('beam', () => drawn(256, 256, (g) => {
  const f = g.createLinearGradient(0, 0, 0, 256)
  f.addColorStop(0, 'rgba(255,255,255,.9)'); f.addColorStop(0.45, 'rgba(255,255,255,.28)'); f.addColorStop(0.95, 'rgba(255,255,255,0)')
  g.filter = 'blur(14px)'
  g.fillStyle = f
  g.beginPath(); g.moveTo(110, 14); g.lineTo(146, 14); g.lineTo(214, 250); g.lineTo(42, 250); g.fill()
}))

/** Where the seats are and how big the table is: one behind each side for two, else all on the far side, so that every face is seen. */
function plan(n) {
  if (n < 3) return { rx: 0.5, rz: 0.5, places: [-1, 1].slice(0, n).map((o) => ({ x: o * 0.76, z: -0.16, turn: atan2(o * 0.62, -0.78) })) }
  const X = max(0.62, (n - 1) * 0.275)
  const places = Array.from({ length: n }, (_, i) => {
    const x = X * ((2 * i) / (n - 1) - 1), z = -0.32 - 0.46 * Math.sqrt(1 - (x / (X + 0.2)) ** 2)
    return { x, z, turn: atan2(x * 0.5, z - 0.6) } // to the middle and a little to who looks at them
  })
  return { rx: max(0.56, X - 0.08), rz: 0.46, places }
}

export default function makeTable({ game, seats: n, day = false, cheap = n > 4 }) {
  const scene = new Scene(), camera = new PerspectiveCamera(24, 1, 0.1, 40), { rx, rz, places } = plan(n), R = rz
  const sky = new HemisphereLight(day ? '#fff6e6' : '#8d8fd0', day ? '#c9a27c' : '#5a3a40', day ? 2.2 : 1.15), front = new DirectionalLight(day ? '#fff4e0' : '#ffcfa8', day ? 1.7 : 0.75), back = new DirectionalLight(day ? '#ffe9d0' : '#ff7fa8', day ? 0.6 : 1.15)
  front.position.set(-2, 2.6, 4)
  back.position.set(2.4, 2.2, -3)
  const lamp = new SpotLight('#ffcf8a', 0, 7, 0.86, 0.75, 1.3)
  lamp.position.set(0, 2.42, 0.25)
  lamp.target.position.set(0, 0, -0.1)
  lamp.castShadow = true
  lamp.shadow.mapSize.set(1024, 1024)
  lamp.shadow.radius = 5
  lamp.shadow.bias = -0.0004
  lamp.shadow.normalBias = 0.02
  scene.add(sky, front, back, lamp, lamp.target)

  // the floor under it all
  const carpet = mesh(once('carpet', () => new CircleGeometry(1, 72).rotateX(-PI / 2)), new MeshStandardMaterial({ map: rug(game), roughness: 1 }), 0, 0.004, 0, false)
  carpet.scale.set(rx + 0.82, 1, rz + 0.82)
  const glow = new Mesh(once('flat', () => new PlaneGeometry(2, 2).rotateX(-PI / 2)), new MeshBasicMaterial({ map: pool(), color: day ? '#8a5a35' : '#ff9d4d', transparent: true, opacity: 0.3, depthWrite: false }))
  glow.scale.set(rx * 1.6 + 1.7, 1, 2.1)
  scene.add(glow, carpet)

  // the table
  const top = mesh(lathe([[0, TOP], [R - 0.02, TOP], [R, TOP - 0.008], [R, TOP - 0.032], [R - 0.02, TOP - 0.042], [0, TOP - 0.042]], 72), once('table side', () => new MeshPhysicalMaterial({ color: '#7a4626', roughness: 0.4, clearcoat: 0.5, envMap: shine() })))
  const face = mesh(carpet.geometry, once('table top', () => new MeshPhysicalMaterial({ map: wood(), roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, envMap: shine(), envMapIntensity: 0.6 })), 0, TOP + 0.0008, 0, false)
  face.scale.set(rx - 0.018, 1, rz - 0.018)
  const band = mesh(new TorusGeometry(R + 0.001, 0.0065, 8, 90).rotateX(PI / 2), once('brass', () => new MeshStandardMaterial({ color: '#e2b155', roughness: 0.28, metalness: 0.85, envMap: shine(), envMapIntensity: 1.6 })), 0, TOP - 0.02)
  const leg = mesh(once('leg', () => lathe([[0, 0], [0.27, 0], [0.28, 0.012], [0.25, 0.03], [0.09, 0.055], [0.05, 0.09], [0.043, 0.3], [0.05, 0.5], [0.12, 0.58]], 40)), top.material)
  top.scale.x = band.scale.x = rx / rz
  scene.add(top, face, band, leg)
  if (rx > 0.95) { // a long table stands on two
    const other = leg.clone()
    leg.position.x = -rx * 0.52
    other.position.x = rx * 0.52
    scene.add(other)
  }

  const thing = mini(game)
  thing.root.position.y = TOP + 0.001
  thing.root.position.z = n < 3 ? 0.02 : 0.06
  thing.root.rotation.y = n < 3 ? 0 : -0.12
  thing.root.scale.setScalar(game === 'connect-four' || game === 'row-rush' ? 0.92 : 1.08)
  scene.add(thing.root)

  // the lamp
  const shade = new Group(), warm = new MeshStandardMaterial({ color: '#fff1cf', emissive: '#ffd58a', emissiveIntensity: 0 })
  const outside = once('enamel', () => new MeshPhysicalMaterial({ color: '#c23b57', roughness: 0.3, clearcoat: 1, envMap: shine(), side: DoubleSide }))
  shade.add(
    mesh(once('shade', () => lathe([[0.035, 0.2], [0.055, 0.17], [0.11, 0.145], [0.18, 0.09], [0.225, 0.02], [0.232, 0], [0.222, 0.004], [0.172, 0.082], [0.1, 0.136], [0.035, 0.16]], 48)), outside, 0, 0, 0, false),
    mesh(once('collar', () => lathe([[0, 0.245], [0.018, 0.245], [0.03, 0.225], [0.038, 0.198], [0.036, 0.19]], 24)), band.material, 0, 0, 0, false),
    mesh(once('rim', () => new TorusGeometry(0.231, 0.0045, 8, 60).rotateX(PI / 2)), band.material, 0, 0, 0, false),
    mesh(once('bulb', () => new SphereGeometry(0.058, 24, 18)), warm, 0, 0.055, 0, false),
    mesh(once('cord', () => new CylinderGeometry(0.0055, 0.0055, 3, 8)), once('dark', () => new MeshStandardMaterial({ color: '#2a2028', roughness: 0.8 })), 0, 1.74, 0, false),
  )
  shade.position.set(0, 1.86, 0.05)
  shade.scale.setScalar(rx > 0.95 ? 1.25 : 1)
  // the air under it, behind everybody
  const cone = new Mesh(once('air', () => new PlaneGeometry(1, 1).translate(0, -0.5, 0)), new MeshBasicMaterial({ map: beam(), color: '#ffb768', transparent: true, opacity: 0, blending: day ? NormalBlending : AdditiveBlending, depthWrite: false }))
  cone.scale.set(rx * 2.4 + 2.2, 2.3, 1)
  cone.position.set(0, 2.12, -1.15)
  scene.add(shade, cone)

  // the stools
  const stools = places.map(({ x, z }, i) => {
    const s = new Group(), pad = mesh(once('pad', () => lathe([[0, SEAT + 0.02], [0.05, SEAT + 0.019], [0.1, SEAT + 0.013], [0.142, SEAT - 0.004], [0.15, SEAT - 0.024], [0.142, SEAT - 0.042], [0, SEAT - 0.046]], 36)), new MeshStandardMaterial({ color: '#d99a4e', roughness: 0.85 }))
    s.add(pad, mesh(once('stool leg', () => lathe([[0, 0], [0.12, 0], [0.125, 0.008], [0.1, 0.02], [0.03, 0.035], [0.022, 0.06], [0.022, SEAT - 0.04]], 28)), band.material))
    const halo = mesh(once('halo', () => new TorusGeometry(0.172, 0.008, 8, 60).rotateX(PI / 2)), new MeshBasicMaterial({ color: '#ffc56e', transparent: true, opacity: 0, toneMapped: false }), 0, SEAT - 0.018, 0, false)
    halo.receiveShadow = false
    const call = new Mesh(once('flat', () => 0), new MeshBasicMaterial({ map: pool(), color: '#ffb04a', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, toneMapped: false }))
    call.scale.setScalar(0.3)
    call.position.y = SEAT + 0.03
    s.add(halo, call)
    s.position.set(x, 0, z)
    scene.add(s)
    return { pad, halo, call }
  })

  const guests = places.map(() => null)
  let burns = 1, wants = 1, gone = false, eager = 0
  const poses = places.map(() => ({ move: 'sit', seat: SEAT, table: TOP, gaze: [0, 0] }))
  const v = new Vector3()

  const set = {
    scene, camera, places,
    ready: Promise.resolve(),
    /** Who sits where. Resolves when everybody is dressed. */
    seat(list) {
      const waits = []
      places.forEach((p, i) => {
        const who = list[i], g = guests[i], stool = stools[i]
        stool.free = !who
        stool.on = !!who?.ready
        if (!who) { g?.avatar.dispose(); guests[i] = null; return }
        if (g && g.name === who.name) { if (JSON.stringify(who.look) !== JSON.stringify(g.look)) { g.look = who.look; waits.push(g.avatar.set(who.look)) } }
        else {
          g?.avatar.dispose()
          const avatar = makeAvatar(who.look, { cheap, shadow: true })
          avatar.root.position.set(p.x, 0, p.z)
          avatar.root.rotation.y = p.turn
          scene.add(avatar.root)
          guests[i] = { avatar, name: who.name, look: who.look }
          // Hair and coats hang before anybody sees them.
          waits.push(avatar.ready.then(() => { for (let t = 0; t < 14; t++) avatar.update(1 / 30, poses[i]) }))
        }
        if (guests[i]) {
          if (who.ready && guests[i].was === false) guests[i].avatar.react('fire')
          guests[i].was = !!who.ready
          guests[i].avatar.root.visible = who.here !== false
          stool.away = who.here === false
        }
      })
      return (set.ready = Promise.all(waits))
    },
    react(i, name) { guests[i]?.avatar.react(name) },
    light(k) { wants = k },
    /** They look up when somebody comes near. */
    greet(on) { eager = on ? 1 : 0; if (on) guests.find(Boolean)?.avatar.react('wave') },
    fit(aspect) {
      // Everybody has to be in the picture, on a phone and on a wide screen.
      const half = abs(places[0].x) + 0.4, tan = Math.tan((camera.fov * PI) / 360), tall = 2.2
      const d = max(half / (tan * aspect), tall / 2 / tan) * 1.02
      camera.aspect = aspect
      camera.position.set(0, 1.55 + d * 0.13, d + 0.1)
      camera.lookAt(0, 1.02, -0.1)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
    },
    spots(aspect) {
      set.fit(aspect)
      return places.map(({ x, z }, i) => {
        const high = guests[i]?.avatar.height ?? 1.3
        const head = headAt(v, camera, x, SEAT + high * 0.68, z)
        v.set(x, SEAT, z).project(camera)
        return { ...head, foot: (1 - v.y) / 2 }
      })
    },
    update(dt, now) {
      burns += (wants - burns) * (1 - Math.exp(-dt * 5))
      const flicker = 1 + 0.012 * sin(now * 7.1) + 0.01 * sin(now * 12.7)
      lamp.intensity = burns * flicker * (day ? 9 : 21)
      warm.emissiveIntensity = burns * (day ? 1.1 : 2.6)
      cone.material.opacity = burns * (day ? 0.1 : 0.34)
      glow.material.opacity = day ? 0.16 : 0.1 + burns * 0.3
      thing.update?.(now)
      stools.forEach((s, i) => {
        const pulse = 0.5 + 0.5 * sin(now * 2.6 + i)
        s.halo.material.opacity = s.free ? 0.45 + 0.55 * pulse : s.on ? 0.95 : 0
        s.call.material.opacity = s.free ? (day ? 0.5 : 0.3) + 0.35 * pulse : 0
        s.halo.material.color.set(s.on ? '#5fe0a0' : '#ffc56e')
      })
      guests.forEach((g, i) => {
        if (!g) return
        const { gaze } = poses[i], t = now * 0.33 + i * 2.1
        gaze[0] = (abs(sin(t)) > 0.6 ? 0.45 * sin(i * 2.4 + Math.floor(t / PI)) : 0) * (1 - eager)
        gaze[1] = eager ? 0.14 : abs(sin(t * 0.61 + 1)) > 0.84 ? -0.14 : 0.09 // now and then down to the game
        g.avatar.update(dt || 1 / 60, poses[i])
      })
    },
    dispose() {
      if (gone) return
      gone = true
      guests.forEach((g) => g?.avatar.dispose())
      top.geometry.dispose(); band.geometry.dispose()
      for (const m of [carpet, glow, cone]) m.material.dispose()
      for (const s of stools) { s.pad.material.dispose(); s.halo.material.dispose(); s.call.material.dispose() }
      warm.dispose()
      thing.release()
      lamp.shadow.map?.dispose()
    },
  }
  return set
}

// The picture of a match of Wet Paint. It asks the live game for the moment in every
// frame and shows it; nothing in here decides anything.
//
//   const scene = makeScene(canvas, { live, looks, me, labels, map, top, onHud, onLost })     null without WebGL
//   scene.ask(steer.read)   scene.toFloor(px, py) → [x, y] in the rules' metres   scene.dispose()
import { CircleGeometry, Color, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Vector3 } from 'three'
import makeStage from '../../../arcade/runner/stage'
import game from '../../shared/games/wet-paint.js'
import makeCloth from './cloth.js'
import makeDrops from '../drops.js'
import stepAside from '../stepAside.js'
import makeWhere from '../where.js'
import makeFigure, { makeGear } from './figures.js'
import makeLoft, { windows } from './loft.js'
import makeSounds from './sounds.js'

export const INKS = ['#f04e1a', '#2f1fc4'] // vermilion, ultramarine
const { CELL, LEAST, FLIGHT } = game.look
const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), thumbs = window.matchMedia('(hover: none) and (pointer: coarse)')
const TPS = 128, FOV = 34, HALF = (FOV * Math.PI) / 360, TALL = 2 * Math.tan(HALF), HIGH = 0.96
// How far one sees over the floor for each metre the camera is away: ahead of the point it looks at, and on this side of it.
const AHEAD = Math.sin(HIGH) / Math.tan(HIGH - HALF) - Math.cos(HIGH), BEHIND = Math.cos(HIGH) - Math.sin(HIGH) / Math.tan(HIGH + HALF)
const mix = (a, b, k) => a + (b - a) * k
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }

export default function makeScene(canvas, { live, looks, me, labels, map, top, onHud, onLost }) {
  let built = false // the stage tells its size at once, before the scene is there
  const stage = makeStage(canvas, { fov: FOV, near: 0.5, far: 260, onFrame: frame, onSize: () => built && fit(), onLost })
  if (!stage) return null
  const { scene, camera, renderer } = stage, seats = live.seats, [w, h] = game.sizeOf(seats), W = w * CELL, H = h * CELL
  const env = windows(), loft = makeLoft({ W, H, inks: INKS, env }), drops = makeDrops(env), sounds = makeSounds(), tints = INKS.map((c) => new Color(c))
  const gear = makeGear({ inks: INKS, env, many: seats }), order = looks.map((_, i) => i).sort((a, b) => (a === me) - (b === me)) // the own ring lies over the others
  const people = looks.map((who, i) => makeFigure(who, { gear, own: i === me, cheap: i !== me && (seats > 4 || stage.quality < 2), shadow: stage.quality > 0 }))
  people.forEach((p) => { p.hide(); scene.add(p.group) })
  scene.add(loft.group, drops.mesh, gear.group)

  const { sun } = stage.light({ from: [-7, 12, -5], sun: '#fff2dd', power: 3.0, sky: '#eef1ff', ground: '#8d7f86', fill: 1.15 }), down = sun.position.clone().setZ(-5).normalize()
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 2, far: 60 })
  sun.shadow.camera.updateProjectionMatrix()
  stage.air('#5f5862', 40, 120)

  let cloth = null, time = 100, away = 20, hudAt = 0, mapAt = 0, begun = false, ended = 0, second = 99, tin = 0, shake = 0, pushed = -1, asked = 0, roof = null
  const aside = map && stepAside(map, canvas), where = makeWhere(canvas), aim = new Vector3(), ray = new Vector3(), spot = new Vector3(), own = { x: W / 2, y: H / 2 }, X = (x) => x - W / 2, Z = (y) => H / 2 - y

  function fit() {
    const { w: wide, h: tall } = stage.size
    if (!wide) return
    // So many metres across and deep at least: a phone held upright sees less to the sides, more ahead.
    away = Math.max(9.4 / (TALL * (wide / tall)), Math.min(wide, tall) < 480 && wide > tall ? 9.6 / TALL : 12.4 / TALL)
  }
  const near = (x, y) => 1 / (1 + ((x - own.x) ** 2 + (y - own.y) ** 2) * 0.03)

  // ── tins in the air ──
  const splat = new IcosahedronGeometry(1, 3), rim = new RingGeometry(0.93, 1, 56).rotateX(-Math.PI / 2), disc = new CircleGeometry(1, 48).rotateX(-Math.PI / 2)
  const tins = looks.map(() => {
    const blob = new Mesh(splat, new MeshStandardMaterial({ roughness: 0.12, envMap: env })), flat = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }
    const edge = new Mesh(rim, new MeshBasicMaterial({ ...flat, opacity: 0.9 })), fill = new Mesh(disc, new MeshBasicMaterial({ ...flat, opacity: 0.2 }))
    blob.castShadow = true
    for (const m of [blob, edge, fill]) { m.visible = false; scene.add(m) }
    return { blob, edge, fill, way: null, waits: false }
  })
  const landings = []
  function fly(i, p, from, dt) {
    const t = tins[i]
    if (!p.on || !p.fly) t.waits = false
    if (p.on && p.fly && !t.way && !t.waits) {
      t.way = { x: from.x + Math.cos(from.a) * 0.6, y: from.y + Math.sin(from.a) * 0.6, k: 1 - p.fly / FLIGHT, team: p.team }
      for (const m of [t.blob, t.edge, t.fill]) { m.visible = true; m.material.color.copy(tints[p.team]) }
      sounds.throw(i === me ? 1 : near(from.x, from.y) * 0.7)
    }
    if (!t.way) return
    const a = t.way
    a.k += (dt * TPS) / FLIGHT
    if (p.fly) Object.assign(a, { fx: p.fx, fy: p.fy, fr: p.fr })
    const lands = a.k >= 1 || (!p.fly && a.k > 0.5)
    if (lands || !p.fly) {
      for (const m of [t.blob, t.edge, t.fill]) m.visible = false
      t.way = null
      t.waits = p.fly > 0
      if (!lands) return // the server knew better: nothing was thrown
      landings.push({ x: a.fx, y: a.fy, r: a.fr, team: a.team, at: time })
      if (landings.length > 8) landings.shift()
      drops.burst(X(a.fx), Z(a.fy), a.fr, INKS[a.team], stage.quality > 1 ? 36 : 18)
      sounds.splash(i === me ? 1 : near(a.fx, a.fy))
      return
    }
    const k = Math.min(1, a.k), x = X(mix(a.x, a.fx, k)), z = Z(mix(a.y, a.fy, k)), y = 0.85 + Math.sin(k * Math.PI) * 0.75 - k * 0.7, size = 0.13 + a.fr * 0.085
    t.blob.position.set(x, y, z)
    t.blob.scale.set(size * (1 + 0.25 * Math.sin(time * 40)), size * (1 - 0.2 * Math.sin(time * 40)), size)
    if (Math.random() < dt * 70) drops.one(x, y, z, (Math.random() - 0.5) * 1.2, 0.4, (Math.random() - 0.5) * 1.2, 0.03 + Math.random() * 0.045, 0.7, INKS[a.team])
    for (const m of [t.edge, t.fill]) m.position.set(X(a.fx), 0.016, Z(a.fy))
    t.edge.scale.setScalar(a.fr)
    t.fill.scale.setScalar(a.fr * ease(k))
  }

  // ── one picture ──
  let hand = null
  function want() {
    const wish = hand(own)
    if (wish.b && !asked && begun && tin < LEAST) sounds.empty()
    asked = wish.b
    live.input = wish
  }

  function frame(dt) {
    time += dt
    if (hand) want()
    const f = live.frame()
    canvas.style.visibility = f || cloth ? '' : 'hidden' // no empty floor before the first word from the server
    if (f) show(f, dt)
    drops.step(dt)
    cloth?.update(renderer, time)
  }

  function show(f, dt) {
    const a = f.past, b = f.next, mine = f.mine?.people[me]?.on ? f.mine : null, now = mine ?? b, over = !!game.over(b), rolls = game.helpOf(b).map(game.rollOf)
    ended = over ? ended + dt : 0
    const list = b.people.map((q, i) => {
      const [p, r, k, off] = i === me && mine ? [f.was.people[i], f.mine.people[i], f.j, f.off] : [a.people[i], q, f.k, null]
      if (!p.on || !r.on || p.team !== r.team || Math.hypot(p.x - r.x, p.y - r.y) > 4) return r
      return { ...r, x: mix(p.x, r.x, k) + (off?.[0] || 0), y: mix(p.y, r.y, k) + (off?.[1] || 0), a: turnTo(p.a, r.a, k), tin: r.tin < p.tin - 0.2 ? r.tin : mix(p.tin, r.tin, k) }
    })
    if (me >= 0 && list[me].on) { own.x = list[me].x; own.y = list[me].y } else if (me < 0 && !begun) { own.x = W / 2; own.y = H / 2 }

    // The others are shown a moment late, so their paint has to wait for them.
    const first = !cloth, late = first ? 0 : Math.max(0, Math.min(0.4, (live.newest.n - mix(a.n, b.n, f.k)) / TPS))
    if (first) { cloth = makeCloth({ w, h, walls: b.walls, inks: INKS, env }); scene.add(cloth.group) }
    list.forEach((p, i) => fly(i, now.people[i], p, dt))
    cloth.tell(now.cells, (x, y, kind) => {
      if (first) return { at: 0, splash: false }
      for (const l of landings) { const d = Math.hypot(x - l.x, y - l.y); if (time - l.at < 0.3 && kind === l.team + 1 && d < l.r + 0.3) return { at: l.at + (d / l.r) * 0.13, splash: true } }
      const byMe = mine && kind === list[me].team + 1 && Math.hypot(x - own.x, y - own.y) < rolls[list[me].team] + 0.6
      return { at: byMe ? time : time + late, splash: false }
    })

    gear.begin(time, LEAST)
    for (const i of order) {
      const p = list[i]
      if (!p.on) { people[i].hide(); continue }
      const speed = over ? 0 : Math.hypot(p.vx, p.vy), roll = rolls[p.team]
      people[i].show({ x: X(p.x), z: Z(p.y), turn: p.a - Math.PI / 2, speed, team: p.team, roll, tin: p.tin, slip: over ? 0 : p.slip }, { dt, wins: over && b.have[p.team] > b.have[1 - p.team], over })
      if (speed > 1.2 && !p.slip) cloth.wet(p.x + Math.cos(p.a) * 0.3, p.y + Math.sin(p.a) * 0.3, roll * 0.95, p.team + 1)
    }
    gear.end()
    label(list)

    const left = Math.max(0, (b.end - b.n) / TPS)
    if (me >= 0) hear(now.people[me], over)
    if (!begun && f.step >= 0) { begun = true; sounds.go() }
    const s = Math.ceil(left)
    if (begun && s < second && s <= 10 && s > 0) sounds.last(s)
    second = s
    if (over && ended === dt) sounds.end(me >= 0 && b.have[list[me].team] > b.have[1 - list[me].team])
    film(list, begun ? 0 : -f.step, over, dt)
    if (time - mapAt > 0.16) { mapAt = time; draw(list) }
    if (time - hudAt > 0.12) {
      hudAt = time
      const r = top.current && where(top.current)
      roof = r && { from: r.left - 40, to: r.right + 40, down: r.bottom + 22 }
      const p = me >= 0 ? now.people[me] : null
      onHud({ left, share: b.have.map((n) => (n / b.free) * 100), team: p?.on ? p.team : -1, tin: p ? p.tin : 0, can: !!p && p.tin >= LEAST, begun, over })
    }
  }

  function hear(p, over) {
    if (!p.on) return
    const speed = Math.hypot(p.vx, p.vy), kind = cloth.kind(p.x, p.y)
    sounds.roll(over || p.slip ? 0 : speed, kind === p.team + 1 ? 1 : kind === 0 ? 0 : 2, time)
    if (begun && tin < LEAST && p.tin >= LEAST) sounds.ready(false)
    if (begun && tin < 1 && p.tin >= 1) sounds.ready(true)
    tin = p.tin
    if (pushed >= 0 && p.pushed !== pushed) { sounds.pushed(); shake = 1 }
    pushed = p.pushed
  }

  function label(list) {
    labels.forEach((el, i) => {
      if (!el) return
      const p = list[i], seen = p.on && i !== me
      let under = false // the time and the bar, which leave only half a name
      if (seen) {
        spot.set(X(p.x), people[i].avatar.height + 0.3, Z(p.y)).project(camera)
        const x = ((spot.x + 1) / 2) * stage.size.w, y = ((1 - spot.y) / 2) * stage.size.h
        under = roof && y < roof.down && x > roof.from && x < roof.to
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`
        if (el.dataset.team !== `${p.team}`) el.dataset.team = p.team
      }
      el.style.opacity = seen && !under && Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 0.98 ? 1 : 0
    })
  }

  // The whole floor, small: where there is still something to do.
  const small = document.createElement('canvas'), pen = small.getContext('2d'), big = map?.getContext('2d')
  small.width = w; small.height = h
  const dots = pen.createImageData(w, h), COLORS = [[222, 211, 190], ...tints.map((c) => { const s = c.clone().convertLinearToSRGB(); return [s.r * 255, s.g * 255, s.b * 255] }), [120, 112, 118]]
  function draw(list) {
    if (!big) return
    if (me >= 0 && list[me].on) { spot.set(X(own.x), 0.6, Z(own.y)).project(camera); aside(((spot.x + 1) / 2) * stage.size.w, ((1 - spot.y) / 2) * stage.size.h) }
    const up = 5
    if (map.width !== w * up) { map.width = w * up; map.height = h * up }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = COLORS[cloth.kindOf(y * w + x)], k = ((h - 1 - y) * w + x) * 4; dots.data[k] = c[0]; dots.data[k + 1] = c[1]; dots.data[k + 2] = c[2]; dots.data[k + 3] = 255 }
    pen.putImageData(dots, 0, 0)
    big.imageSmoothingEnabled = false
    big.drawImage(small, 0, 0, w * up, h * up)
    list.forEach((p, i) => {
      if (!p.on) return
      big.beginPath(); big.arc((p.x / CELL) * up, (h - p.y / CELL) * up, i === me ? 11 : 8, 0, 7)
      big.fillStyle = i === me ? '#ffffff' : INKS[p.team]; big.fill()
      big.lineWidth = 4; big.strokeStyle = i === me ? '#17131a' : '#ffffff'; big.stroke()
    })
  }

  // How far away the camera has to be to show the whole cloth below a strip of `top` (a share of the height), and what it looks at then.
  function all(wide, top, W, H) {
    const under = (up) => HIGH - Math.atan(up * Math.tan(HALF)), high = under(1 - 2 * top), low = under(-0.95), S = Math.sin(HIGH), C = Math.cos(HIGH), w = W + 2.6, h = H + 2.6
    const deep = h / (S * (1 / Math.tan(high) - 1 / Math.tan(low))), across = w / (TALL * wide * S * (C / Math.tan(low) + S))
    const d = Math.max(deep, across) // in the middle of what is free, but the near edge stays in the picture
    return [d, Math.max((S * d) / Math.tan(under(-top)), h / 2 + (S * d) / Math.tan(low)) - C * d]
  }

  // From above and behind, never turning while one plays, so that up on the stick is always up on the screen.
  function film(list, before, over, dt) {
    const { w: px, h: py } = stage.size, wide = px / py, done = over && ended > 0.35
    const round = done && wide < 0.8 && !calm.matches // on an upright phone the end is seen from the short side, where the cloth fills the picture
    const [whole, middle] = all(wide, Math.min(over ? 150 : 100, py * 0.3) / py, round ? H : W, round ? W : H)
    const lead = list[me], follow = me >= 0 && lead.on
    let far = follow ? away : Math.min(whole, away * 1.9), x = X(own.x), z = Z(own.y)
    if (follow) { x += lead.vx * 0.10; z -= lead.vy * 0.10 }
    if (!follow) { x = 0; z = far === whole ? middle : 0 }
    if (!calm.matches && before > 0) { const k = ease((before - 60) / 190); far = mix(far, Math.min(whole, away * 2.1), k); x *= 1 - k; z = mix(z, whole > away * 2.1 ? 0 : middle, k) }
    if (done) { far = whole; x = round ? middle : 0; z = round ? 0 : middle } else if (follow || far < whole) {
      // At an edge the picture stands still, but never so that a figure there is under the time or the thumbs.
      const hold = (v, low, high) => (low > high ? (low + high) / 2 : Math.min(high, Math.max(low, v)))
      const across = (far * TALL * wide) / 2, up = far * AHEAD, down = far * BEHIND, top = (2 * Math.min(150, py * 0.3) * up) / py, foot = (2 * (thumbs.matches ? 150 : 60) * down) / py
      x = hold(x, -W / 2 - 1.6 + across, W / 2 + 1.6 - across); z = hold(z, -H / 2 - top + up, H / 2 + foot - down)
    }
    const quick = film.begun ? (over ? 2.6 : 5.5) : 1e4
    film.begun = true
    aim.set(toward(aim.x, x, quick, dt), 0.3, toward(aim.z, z, quick, dt))
    film.far = toward(film.far ?? far, far, over || before > 0 ? 2.6 : 4, dt)
    shake *= Math.exp(-dt * 6)
    film.turn = toward(film.turn ?? 0, round ? Math.PI / 2 : 0, 2.6, dt)
    const d = film.far, j = calm.matches ? 0 : shake * 0.09, back = Math.cos(HIGH) * d
    camera.position.set(aim.x + Math.sin(film.turn) * back + Math.sin(time * 58) * j, aim.y + Math.sin(HIGH) * d, aim.z + Math.cos(film.turn) * back + Math.cos(time * 51) * j)
    camera.lookAt(aim)
    camera.updateMatrixWorld()
    scene.fog.near = d + 16; scene.fog.far = d + 70
    // The shadows are drawn where one looks, in whole steps so that their edges stand still.
    const step = 0.5, sx = Math.round(aim.x / step) * step, sz = Math.round(aim.z / step) * step
    sun.target.position.set(sx, 0, sz)
    sun.position.set(sx, 0, sz).addScaledVector(down, 32)
  }

  built = true
  fit()
  stage.start()
  return {
    /** What the player wants is read right before every picture, so that a press is in it. */
    ask(read) { hand = read },
    toFloor(px, py) {
      ray.set((px / stage.size.w) * 2 - 1, 1 - (py / stage.size.h) * 2, 0.5).unproject(camera).sub(camera.position)
      if (ray.y > -1e-3) return null
      const t = -camera.position.y / ray.y
      return [camera.position.x + ray.x * t + W / 2, H / 2 - (camera.position.z + ray.z * t)]
    },
    dispose() { sounds.stop(); people.forEach((p) => p.dispose()); env.dispose(); stage.dispose() },
  }
}

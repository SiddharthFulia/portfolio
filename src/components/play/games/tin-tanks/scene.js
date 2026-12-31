// The picture of a match of Tin Tanks. It asks the live game for the moment in every
// frame and shows it; nothing in here decides anything.
//
//   const scene = makeScene(canvas, { live, looks, me, labels, bar, map, onHud, onLost })     null without WebGL
//   scene.want(steer, dt)   scene.toFloor(px, py) → [x, y] in the rules' metres   scene.dispose()
import { Vector3 } from 'three'
import makeStage from '../../../arcade/runner/stage'
import game from '../../shared/games/tin-tanks.js'
import makeDrops from '../drops.js'
import makeGlide, { clear } from './glide.js'
import stepAside from '../stepAside.js'
import { makeMarbles, makeSight, makeTracks, PRINT } from './marks.js'
import makeSounds from './sounds.js'
import makeTank from './tank.js'
import makeTins from './tins.js'
import makeYard, { sky } from './yard.js'

export const COLORS = ['#e23b2e', '#2470dc', '#f2b51d', '#2c9c50', '#8a48cf', '#efe9dd']
const { TANK, SHELL, MUZZLE, SHOTS, SAFE, FULL } = game.look
const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), thumbs = window.matchMedia('(hover: none) and (pointer: coarse)')
const TPS = 128, FOV = 30, HALF = (FOV * Math.PI) / 360, TALL = 2 * Math.tan(HALF), HIGH = 1.10, AIR = 0.3
// How far one sees over the sand for each metre the camera is away: ahead of the point it looks at, and on this side of it.
const AHEAD = Math.sin(HIGH) / Math.tan(HIGH - HALF) - Math.cos(HIGH), BEHIND = Math.cos(HIGH) - Math.sin(HIGH) / Math.tan(HIGH + HALF)
const mix = (a, b, k) => a + (b - a) * k
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const turnTo = (a, b, k) => a + wrap(b - a) * k
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))

export default function makeScene(canvas, { live, looks, me, labels, bar, map, onHud, onLost }) {
  let built = false
  const stage = makeStage(canvas, { fov: FOV, near: 0.5, far: 200, onFrame: frame, onSize: () => built && fit(), onLost })
  if (!stage) return null
  const { scene, camera } = stage, seats = live.seats, env = sky(), yard = makeYard({ env }), sounds = makeSounds()
  const tanks = looks.map((look, i) => makeTank(look, { color: COLORS[i], seat: i, own: i === me, cheap: seats > 3 || stage.quality < 2, shadow: stage.quality > 1 }))
  const tins = makeTins({ env, many: seats, colors: COLORS })
  const glides = looks.map(() => makeGlide()), seen = looks.map(() => ({ x: 0, y: 0, h: 0, a: 0, ran: 0, shots: -1, lid: 1, in: 0 }))
  const tracks = makeTracks(), marbles = makeMarbles(seats * SHOTS, COLORS.slice(0, seats), env), sight = makeSight(), dust = makeDrops(env, 200, 0.9)
  const balls = Array.from({ length: seats * SHOTS }, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, hops: 0, ox: 0, oy: 0 }))
  scene.add(yard.group, tracks.mesh, marbles.ball, marbles.tails, sight.mesh, dust.mesh, tins.group, ...tanks.map((t) => t.group))

  const { sun } = stage.light({ from: [-8, 14, -5], sun: '#fff0cf', power: 3.5, sky: '#dcecff', ground: '#a98f5c', fill: 1.0 }), down = sun.position.clone().setZ(-5).normalize()
  Object.assign(sun.shadow.camera, { left: -12.5, right: 12.5, top: 12.5, bottom: -12.5, near: 2, far: 60 })
  sun.shadow.camera.updateProjectionMatrix()
  stage.air('#7d9a52', 60, 150)

  let time = 0, round = -1, W = 14, H = 11, s = null, f = [0, 0], begun = false, ended = 0, hudAt = 0, mapAt = 0, shake = 0, grind = 0, warned = false, asked = 0, close = false, near = 9
  const aim = new Vector3(), ray = new Vector3(), spot = new Vector3(), own = { x: 0, y: 0, a: 0 }, X = (x) => x - W / 2, Z = (y) => H / 2 - y
  const heard = (x, y) => (close ? 1 / (1 + ((x - own.x) ** 2 + (y - own.y) ** 2) * 0.03) : 0.75)
  yard.on = (what, a, b) => {
    if (what === 'grind') { grind = a; return }
    for (let i = 0; i < 5; i++) dust.one(X(a) + Math.random() - 0.5, 0.1, Z(b) + Math.random() - 0.5, (Math.random() - 0.5) * 1.6, 1.4 + Math.random(), (Math.random() - 0.5) * 1.6, 0.03 + Math.random() * 0.04, 0.7, '#d9b77f')
  }

  function fit() {
    const { w, h } = stage.size
    if (!w) return
    // The whole yard when a tank is still large enough in it. Else the camera goes along.
    const whole = Math.max((W + 1.8) / (TALL * (w / h)), ((H + 1.4) * Math.sin(HIGH) * 1.05) / TALL)
    close = h / (whole * TALL) < 37
    near = Math.max(8.8 / (TALL * (w / h)), 8.2 / TALL)
    if (near > whole) near = whole
  }

  // ── one picture ──
  let hand = null
  function want(dt) {
    const wish = hand(own, dt)
    if (wish.b && !asked && s && me >= 0 && s.tanks[me].in && s.k > s.go) { let free = 0; for (let n = 0; n < SHOTS; n++) free += s.shells[me * SHOTS + n].on ? 0 : 1; if (!free) sounds.empty() }
    asked = wish.b
    live.input = wish
  }

  function frame(dt) {
    time += dt
    if (hand) want(dt)
    const now = live.frame()
    canvas.style.visibility = now || s ? '' : 'hidden' // no empty yard before the first word from the server
    if (now) show(now, dt)
    dust.step(dt); tracks.step(time); marbles.step(dt)
    shake *= Math.exp(-dt * 7)
  }

  function lay(state) {
    round = state.round; W = state.W; H = state.H
    yard.lay(state); tracks.clear(); marbles.clear(); warned = false
    tanks.forEach((t) => t.whole())
    glides.forEach((g) => g.reset())
    balls.forEach((b) => { b.on = false })
    seen.forEach((q, i) => Object.assign(q, { shots: -1, lid: 1, in: state.tanks[i].in }))
    fit()
    if (round > 1) sounds.ready()
  }

  function show(now, dt) {
    const guess = now.mine && now.mine.round === now.next.round ? now.mine : null, told = now.next, over = !!game.over(told)
    const [a, b, k] = guess ? [now.was.round === guess.round ? now.was : guess, guess, now.j] : [now.past.round === told.round ? now.past : told, told, now.k]
    s = b
    f = game.fence(b)
    if (b.round !== round || b.W !== W || b.H !== H || (b.k < 8 && b.round === 1 && b.many !== lay.many)) { lay.many = b.many; lay(b) }
    ended = told.end || over ? ended + dt : 0
    yard.update(time, dt, b, f)

    // ── tanks ──
    const drawn = b.tanks.map((q, i) => {
      const t = tanks[i], p = a.tanks[i], old = seen[i], alive = q.in && told.tanks[i].in
      t.group.visible = !!q.on || t.gone
      if (!q.on) return null
      if (!alive) {
        if (old.in) { old.in = 0; if (!t.gone) broken(i, told.tanks[i].by) }
        t.step(dt, told.end > 0 || over)
        return null
      }
      old.in = 1
      const flat = { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), h: turnTo(p.h, q.h, k) }
      const [x, y] = !guess ? [flat.x, flat.y] : i === me ? clear(b, f, flat.x + (now.off[0] || 0), flat.y + (now.off[1] || 0), TANK * 0.97) : glides[i].at(b, f, flat, live.newest.round === b.round ? live.newest.tanks[i] : flat, dt)
      const h = turnTo(old.h, flat.h, old.shots < 0 ? 1 : 1 - Math.exp(-dt * (i === me ? 60 : 22))), gun = turnTo(old.a, turnTo(p.a, q.a, k), old.shots < 0 ? 1 : 1 - Math.exp(-dt * (i === me ? 60 : 22)))
      const far = Math.hypot(x - old.x, y - old.y), spin = dt > 0 ? wrap(h - old.h) / dt : 0, speed = (told.end && !guess) || b.k <= b.go || over ? 0 : q.v
      if (old.shots >= 0 && far < 1) {
        old.ran += far + Math.abs(spin * dt) * 0.08
        for (let n = 0; old.ran > PRINT && n < 8; n++) {
          old.ran -= PRINT
          const back = Math.min(far, old.ran) * (q.v < 0 ? -1 : 1)
          tracks.add(X(x - Math.cos(h) * back), Z(y - Math.sin(h) * back), h - Math.PI / 2, time)
        }
      }
      if (old.shots >= 0 && q.shots !== old.shots && ((q.shots - old.shots) & 255) < 9) fires(i, x, y, gun)
      if (old.lid && !told.tanks[i].lid && old.shots >= 0) { t.popLid(); sounds.lid(i === me); if (i === me) shake = 1; for (let n = 0; n < 9; n++) dust.one(X(x), 0.5, Z(y), (Math.random() - 0.5) * 4, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 4, 0.02 + Math.random() * 0.03, 0.6, '#fff1c9') }
      Object.assign(old, { x, y, h, a: gun, shots: q.shots, lid: told.tanks[i].lid })
      // Close to a wall the barrel goes back into the tower.
      let out = MUZZLE
      while (out > 0.34 && (game.solid(b, x + Math.cos(gun) * out, y + Math.sin(gun) * out, f) || x + Math.cos(gun) * out < f[0] || y + Math.sin(gun) * out < f[1] || x + Math.cos(gun) * out > W - f[0] || y + Math.sin(gun) * out > H - f[1])) out -= 0.03
      let free = 0
      if (i === me) for (let n = 0; n < SHOTS; n++) free += b.shells[i * SHOTS + n].on ? 0 : 1
      t.show({ x: X(x), z: Z(y), turn: h - Math.PI / 2, aim: gun - Math.PI / 2, speed, spin, lid: told.tanks[i].lid, safe: told.tanks[i].safe / SAFE, free, back: MUZZLE - out }, dt, time)
      t.step(dt, false)
      return { x, y, a: gun, v: speed }
    })
    tins.begin()
    for (const t of tanks) t.draw(tins)
    tins.end()
    const mine = drawn[me]
    if (mine) Object.assign(own, mine)

    // ── marbles ──
    b.shells.forEach((q, n) => {
      const p = a.shells[n], ball = balls[n], owner = Math.floor(n / SHOTS)
      if (!q.on || over) {
        if (ball.on) { ball.on = false; marbles.off(n); sounds.done(heard(ball.x, ball.y)); for (let i = 0; i < 6; i++) dust.one(X(ball.x), AIR, Z(ball.y), (Math.random() - 0.5) * 2.4, 0.8 + Math.random() * 1.4, (Math.random() - 0.5) * 2.4, 0.015 + Math.random() * 0.025, 0.5, COLORS[owner]) }
        return
      }
      const x = p.on ? mix(p.x, q.x, k) : q.x, y = p.on ? mix(p.y, q.y, k) : q.y
      if (!ball.on) {
        // Somebody else's is known only when it has already flown for a while: it leaves the gun and catches up.
        const from = drawn[owner]
        ball.ox = ball.oy = 0
        if (owner !== me && from) { const ox = from.x + Math.cos(from.a) * MUZZLE - x, oy = from.y + Math.sin(from.a) * MUZZLE - y; if (Math.hypot(ox, oy) < 1.7) { ball.ox = ox; ball.oy = oy } }
      } else {
        const dx = ball.gx + ball.vx * dt - x, dy = ball.gy + ball.vy * dt - y, off = Math.hypot(dx, dy)
        if (q.hops === ball.hops && off > 0.02 && off < 1.2) { ball.ox += dx; ball.oy += dy }
        if (q.hops < ball.hops) { sounds.knock(heard(x, y), q.hops); for (let i = 0; i < 5; i++) dust.one(X(x), AIR, Z(y), (Math.random() - 0.5) * 2.2, 0.6 + Math.random() * 1.6, (Math.random() - 0.5) * 2.2, 0.012 + Math.random() * 0.022, 0.5, '#dcb57c') }
      }
      const fade = Math.exp(-dt * 11)
      ball.ox *= fade; ball.oy *= fade
      Object.assign(ball, { on: true, gx: x, gy: y, vx: q.vx, vy: q.vy, hops: q.hops, x: x + ball.ox, y: y + ball.oy })
      marbles.set(n, X(ball.x), Z(ball.y), SHELL * (q.hops ? 1.15 : 1.0 + 0.1 * Math.sin(time * 30)))
    })
    sight.show(mine && !told.end && !over ? line(b, mine) : [])

    // ── what one hears and reads ──
    if (!begun && now.step >= 0) begun = true
    const go = b.k > b.go
    if (go && !show.go) sounds.go()
    show.go = go
    if (b.k - b.go > FULL && !warned && !told.end) { warned = true; sounds.closing() }
    sounds.drive(mine && !told.end ? mine.v : 0, dt, grind > 0.01 && !told.end && !over)
    if (told.end && !show.end) sounds.won(told.won === me)
    show.end = told.end
    label(drawn)
    film(drawn, told, over, dt)
    if (close && time - mapAt > 0.05) { mapAt = time; draw(b, drawn) }
    if (time - hudAt > 0.1) {
      hudAt = time
      onHud({
        round: told.round, goal: told.goal, won: told.end || over ? told.won : -2, ready: b.k <= b.go && told.round > 1 ? 1 : 0, over, close, begun, out: me >= 0 && !told.tanks[me].in && told.tanks[me].on,
        closing: b.k - b.go > FULL && !told.end, list: told.tanks.map((t) => ({ on: t.on, in: t.in, lid: t.lid, wins: t.wins })),
      })
    }
  }

  function fires(i, x, y, a) {
    tanks[i].fired()
    sounds.fire(i === me ? 1 : heard(x, y))
    const mx = x + Math.cos(a) * MUZZLE, my = y + Math.sin(a) * MUZZLE
    for (let n = 0; n < 7; n++) { const w = a + (Math.random() - 0.5) * 1.1, v = 0.8 + Math.random() * 2.2; dust.one(X(mx), TOPS, Z(my), Math.cos(w) * v, 0.3 + Math.random() * 0.8, -Math.sin(w) * v, 0.018 + Math.random() * 0.03, 0.4, '#fdf6e4') }
  }
  const TOPS = 0.38
  function broken(i, by) {
    const old = seen[i], x = old.x, y = old.y
    // The driver goes to the nearest rim, beside whoever sits there already.
    const sides = [[x, 0], [W - x, 1], [y, 2], [H - y, 3]].sort((p, q) => p[0] - q[0])[0][1], along = (v, most) => Math.min(most - 0.6, Math.max(0.6, v)) + (i % 2 ? 0.25 : -0.25)
    const rim = sides === 0 ? [-W / 2 - 0.62, Z(along(y, H)), -Math.PI / 2] : sides === 1 ? [W / 2 + 0.62, Z(along(y, H)), Math.PI / 2] : sides === 2 ? [X(along(x, W)), H / 2 + 0.62, 0] : [X(along(x, W)), -H / 2 - 0.62, Math.PI]
    tanks[i].fallApart({ x: rim[0], y: 0.31, z: rim[1], turn: rim[2] }, (wx, wz) => { const px = wx + W / 2, py = H / 2 - wz; return !!s && (game.solid(s, px, py, f) || px < f[0] || py < f[1] || px > W - f[0] || py > H - f[1]) })
    sounds.apart(i === me)
    if (i === me || by === me) shake = i === me ? 1.4 : 0.7
    for (let n = 0; n < 26; n++) { const w = Math.random() * 7, v = 1 + Math.random() * 3; dust.one(X(x), 0.3, Z(y), Math.cos(w) * v, 1.2 + Math.random() * 3, Math.sin(w) * v, 0.02 + Math.random() * 0.05, 0.9, n % 3 ? '#d9b77f' : COLORS[i]) }
  }

  // Where a marble would go: to the first wall and a little beyond.
  const dots = []
  function line(state, from) {
    dots.length = 0
    let x = from.x, y = from.y, dx = Math.cos(from.a) * 0.05, dy = Math.sin(from.a) * 0.05, gone = 0, after = 0, hops = 0
    const wall = (px, py) => game.solid(state, px, py, f) || px < f[0] || py < f[1] || px > W - f[0] || py > H - f[1]
    for (let i = 0; i < 260 && dots.length < 26; i++) {
      if (wall(x + dx + Math.sign(dx) * SHELL, y)) { dx = -dx; hops++ }
      if (wall(x, y + dy + Math.sign(dy) * SHELL)) { dy = -dy; hops++ }
      if (hops > 1 || after > 1.5) break
      x += dx; y += dy; gone += 0.05
      if (hops) after += 0.05
      if (gone > MUZZLE + 0.15 && Math.round(gone / 0.05) % 7 === 0) dots.push([X(x), Z(y), hops ? 0.038 * (1 - after / 1.7) : 0.04])
    }
    return dots
  }

  // A name stands above its tank. Where it would slide under the bar with the rounds, it stands
  // below, and never higher than the bar's lower edge. How far down the bar reaches is asked now and then: with six it wraps on a phone.
  const below = [], TAG = 34
  let low = 0, turns = 0
  function label(drawn) {
    if (turns++ % 40 === 0) low = bar?.current ? bar.current.offsetTop + bar.current.offsetHeight : 0
    labels.forEach((el, i) => {
      if (!el) return
      const p = drawn[i], shows = p && i !== me
      if (shows) {
        const tall = () => ((1 - spot.y) / 2) * stage.size.h
        spot.set(X(p.x), 0.72, Z(p.y)).project(camera)
        below[i] = tall() - TAG < low + (below[i] ? 12 : 3)
        if (below[i]) spot.set(X(p.x), 0, Z(p.y) + 0.55).project(camera)
        el.style.transform = `translate(${((spot.x + 1) / 2) * stage.size.w}px, ${below[i] ? Math.max(tall() + 6, low + 4) : tall() - 12}px) translate(-50%, ${below[i] ? 0 : -100}%)`
      }
      el.style.opacity = shows && Math.abs(spot.x) < 1.04 && Math.abs(spot.y) < 0.98 ? 1 : 0
    })
  }

  // The whole yard, small, when the camera is near.
  const pen = map?.getContext('2d'), aside = map && stepAside(map, canvas)
  function draw(state, drawn) {
    if (!pen) return
    if (drawn[me]) { spot.set(X(drawn[me].x), 0.3, Z(drawn[me].y)).project(camera); aside(((spot.x + 1) / 2) * stage.size.w, ((1 - spot.y) / 2) * stage.size.h) }
    const u = 14
    if (map.width !== W * u || map.height !== H * u) { map.width = W * u; map.height = H * u }
    pen.fillStyle = '#8b7350'; pen.fillRect(0, 0, W * u, H * u)
    pen.fillStyle = '#e2c48f'; pen.fillRect(f[0] * u, f[1] * u, (W - 2 * f[0]) * u, (H - 2 * f[1]) * u)
    pen.fillStyle = '#6d4a2c'
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (game.solid(state, x + 0.5, y + 0.5, f)) pen.fillRect(x * u, (H - 1 - y) * u, u, u)
    const dot = (x, y, r, color, edge) => { pen.beginPath(); pen.arc(x * u, (H - y) * u, r, 0, 7); pen.fillStyle = color; pen.fill(); if (edge) { pen.lineWidth = 3; pen.strokeStyle = edge; pen.stroke() } }
    balls.forEach((b, n) => { if (b.on) dot(b.x, b.y, 3.6, '#17120c') })
    drawn.forEach((p, i) => { if (p) dot(p.x, p.y, i === me ? 11 : 8.5, COLORS[i], i === me ? '#ffffff' : '#2a2118') })
  }

  // From above, never turning, so that up on the stick is always up on the screen.
  function film(drawn, told, over, dt) {
    const wide = stage.size.w / stage.size.h, inW = W - 2 * f[0], inH = H - 2 * f[1]
    const whole = (w, h) => Math.max((w + 1.8) / (TALL * wide), ((h + 1.4) * Math.sin(HIGH) * 1.05) / TALL)
    const lead = drawn[me], follow = close && lead && !over
    // The picture closes in with the fence, but never so far that one sees less than when it goes along.
    let far = follow ? Math.min(near, Math.max(whole(inW, inH), near * 0.8)) : Math.max(whole(mix(W, inW, 0.62), mix(H, inH, 0.62)), 9 / TALL), x = 0, z = 0
    if (follow) { x = X(lead.x) + Math.cos(lead.a) * 0.7; z = Z(lead.y) - Math.sin(lead.a) * 0.7 }
    if (close && !lead && !over) far = whole(W, H)
    if (follow) {
      // At an edge the picture stands still, but never so that a tank there is under the score or the thumbs.
      const hold = (v, low, high) => (low > high ? (low + high) / 2 : Math.min(high, Math.max(low, v)))
      const across = (far * TALL * wide) / 2, up = far * AHEAD, back = far * BEHIND, top = (2 * 70 * up) / stage.size.h, foot = (2 * (thumbs.matches ? 130 : 40) * back) / stage.size.h
      x = hold(x, -W / 2 - 0.9 + across, W / 2 + 0.9 - across); z = hold(z, -H / 2 - top + up, H / 2 + foot - back)
    }
    const quick = film.begun ? 4 : 1e4
    film.begun = true
    aim.set(toward(aim.x, x, quick, dt), 0, toward(aim.z, z, quick, dt))
    film.far = toward(film.far ?? far, far, 2.4, dt)
    const j = calm.matches ? 0 : shake * 0.07, d = film.far
    camera.position.set(aim.x + Math.sin(time * 61) * j, Math.sin(HIGH) * d, aim.z + Math.cos(HIGH) * d + Math.cos(time * 53) * j)
    camera.lookAt(aim)
    camera.updateMatrixWorld()
    const sx = Math.round(aim.x * 2) / 2, sz = Math.round(aim.z * 2) / 2
    sun.target.position.set(sx, 0, sz)
    sun.position.set(sx, 0, sz).addScaledVector(down, 30)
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
      const t = (AIR - camera.position.y) / ray.y
      return [camera.position.x + ray.x * t + W / 2, H / 2 - (camera.position.z + ray.z * t)]
    },
    dispose() { sounds.stop(); tanks.forEach((t) => t.dispose()); yard.dispose(); env.dispose(); stage.dispose() },
  }
}

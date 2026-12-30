// The board of Sokoban: hands, steps, light and sound.
//
//   const board = makeBoard(canvas, host)
//   host.current = { play, away, held, onStep, onUndo }
//     play     { level, hall, won, hint }: what the page knows, read whenever it is needed
//     held()   the way of the key that is down, 'undo', or null
//     onStep(way)   one step: what move() of engine.js says, with `won`, or null
//   board.sync()    the page knows something new
//
// The page keeps the rules, the board keeps the time: a step begins when the one
// before it has ended, so holding a key or a finger walks evenly. A room that is
// larger lying on its side is shown that way. Nothing is drawn while nothing moves.
import { glow, stamps } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawCrate } from './crates'
import { TURN, WAYS, boxAt, isPlace, isWall, turned, walkTo } from './engine'
import { drawWorker } from './figure'
import { HALLS, T, paintHall, paintPlace } from './halls'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const WALK = 165, PUSH = 225, STRAIN = 95, BACK = 105 // ms: a step, a push, the effort before the first one, a step taken back
const HELD = 215          // ms until a key or a finger that stays down walks on
const FAR = 22            // px a finger moves before it means a way
const SIDEWAYS = 1.18     // how much larger the room must get to be laid on its side
const wayOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
const ease = (t) => t * t * (3 - 2 * t)

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), stamp = stamps()
  let view = null, known = null, side = false, room = null, scale = 0, raf = 0, last = 0
  let queue = [], path = [], step = null, finger = null, stuck = null, foot = 0, mark = null
  const man = { x: 0, y: 0, way: 'down', push: 0, bump: 0, cheer: 0 }, crates = [], look = { dip: 0, hint: 0 }
  const real = (way) => (side ? TURN[way] : way)

  /* ── The room on the stage ───────────────────────── */
  const box = (wide, high) => { const m = wide < 700 || high < 420 ? 7 : 26; return [-m, -m, room.cols * T + 2 * m, room.rows * T + 2 * m] }
  const lay = () => {
    const { level } = host.current.play, wide = canvas.clientWidth || 1, high = canvas.clientHeight || 1
    const fits = (c, r) => Math.min(wide / c, high / r)
    side = fits(level.rows, level.cols) > fits(level.cols, level.rows) * SIDEWAYS
    room = side ? turned(level) : level
  }
  const build = () => {
    lay()
    view?.stop()
    view = stageCanvas(canvas, room.cols * T, room.rows * T, { box: (w, h) => { const was = side; lay(); if (was !== side) settle(); return box(w, h) }, redraw: draw })
    settle(); draw()
  }
  const seen = () => { const { level } = host.current.play; return side ? turned(level) : level }
  // Everything stands where the level says.
  const settle = () => {
    const now = seen()
    step = null; queue = []; path = []; mark = null; man.push = man.bump = man.cheer = 0; [man.x, man.y] = now.player
    crates.length = 0; now.boxes.forEach(([x, y]) => crates.push({ x, y, home: isPlace(now, x, y), pop: 0 }))
  }
  const sync = () => {
    const { play } = host.current, was = known
    known = play.level
    if (!was || was.grid !== known.grid) { feel.clear(); man.way = 'down'; build(); if (was) look.dip = 1 } else if (known !== was) {
      const now = seen(), far = Math.abs(now.player[0] - Math.round(man.x)) + Math.abs(now.player[1] - Math.round(man.y))
      const off = now.boxes.map(([x, y], k) => Math.abs(crates[k].x - x) + Math.abs(crates[k].y - y)), moved = off.filter((d) => d > 0.02).length
      if (far > 1 || moved > 1 || Math.max(...off) > 1.02) { settle(); if (far > 2 || moved > 1) look.dip = 1 } else {
        // One step back: both slide to where they came from.
        const i = off.findIndex((d) => d > 0.02)
        queue = []; path = []; man.push = 0
        step = { back: true, t: 0, ms: BACK, from: [man.x, man.y], to: now.player, box: i, start: i < 0 ? null : [crates[i].x, crates[i].y], end: i < 0 ? null : now.boxes[i] }
        crates.forEach((c, k) => { c.home = k !== i && isPlace(now, ...now.boxes[k]) })
      }
    }
    stuck = null
    if (play.hint) look.hint = 1
    wake()
  }

  /* ── Steps ───────────────────────────────────────── */
  const begin = (way, fresh, late = 0) => {
    const [dx, dy] = WAYS[way], from = [Math.round(man.x), Math.round(man.y)], going = man.push > 0.6 && man.way === way
    const got = host.current.onStep(real(way))
    man.way = way
    if (!got) {
      stuck = way; man.push = 0
      if (!fresh) return
      man.bump = 1; queue = []; path = []
      sfx.beep({ freq: 105, type: 'sine', dur: 0.09, gain: 0.09, sweep: -40 }); sfx.noise({ dur: 0.05, gain: 0.025, filterFreq: 480 }); sfx.buzz(8)
      return
    }
    known = host.current.play.level; stuck = null; mark = queue.length || path.length ? mark : null; foot = 1 - foot
    const pushes = got.box >= 0, strain = pushes && !going ? STRAIN : 0, ms = (pushes ? PUSH : WALK) * (queue.length ? 0.62 : 1)
    step = { t: 0, ms, wait: calm.matches ? 0 : strain, from, to: [from[0] + dx, from[1] + dy], box: got.box, home: got.home, won: got.won, foot, pushes, soft: strain > 0 }
    if (pushes) { const [x, y] = step.to; step.start = [x, y]; step.end = [x + dx, y + dy]; crates[got.box].home = false; scrape() } else { man.push = 0; tread() }
    move(late)
  }
  // Wood, tiles, ice and stone sound different under a boot.
  const tread = () => { const hall = host.current.play.hall; sfx.noise({ dur: 0.045, gain: 0.02, filterFreq: [560, 1250, 2100, 900][hall] + foot * 130, filter: hall ? 'bandpass' : 'lowpass' }) }
  const scrape = () => { const hall = host.current.play.hall; sfx.noise({ dur: 0.24, gain: hall === 2 ? 0.02 : 0.034, filterFreq: [380, 620, 1500, 480][hall], sweep: 120, filter: 'bandpass' }); sfx.beep({ freq: 74, type: 'triangle', dur: 0.2, gain: 0.05, sweep: 14 }) }
  const dust = (x, y, dir, n) => feel.sparks(x, y, { color: [HALLS[host.current.play.hall].dust, '#ffffff'], n, speed: 2.1, size: 5, fall: 0.01, life: 22, dir, wide: 1.4 })

  const move = (dt) => {
    const s = step
    if (s.wait > 0) {
      s.wait -= dt; man.push = Math.min(1, man.push + dt / 60)
      const c = crates[s.box], shiver = Math.sin(s.wait * 0.4) * 0.007
      c.x = s.start[0] + shiver * Math.abs(s.end[0] - s.start[0]); c.y = s.start[1] + shiver * Math.abs(s.end[1] - s.start[1])
      if (s.wait > 0) return 0
      dt = -s.wait; s.wait = 0
      dust((s.start[0] + 0.5) * T - (s.end[0] - s.start[0]) * 34, (s.start[1] + 0.9) * T, undefined, 6)
    }
    s.t += dt / s.ms
    const t = Math.min(1, s.t), k = calm.matches ? 1 : s.back ? ease(t) : s.soft ? t * t * (2.2 - 1.2 * t) : t
    man.x = s.from[0] + (s.to[0] - s.from[0]) * k; man.y = s.from[1] + (s.to[1] - s.from[1]) * k
    if (s.pushes) man.push = 1
    if (s.start) { const c = crates[s.box]; c.x = s.start[0] + (s.end[0] - s.start[0]) * k; c.y = s.start[1] + (s.end[1] - s.start[1]) * k }
    if (s.t < 1) return 0
    step = null;[man.x, man.y] = s.to
    if (s.start) { const c = crates[s.box];[c.x, c.y] = s.end; if (s.back) c.home = isPlace(seen(), ...s.end); else land(s, c) }
    return (s.t - 1) * s.ms
  }
  const land = (s, c) => {
    const x = (c.x + 0.5) * T, y = (c.y + 0.5) * T
    if (s.home) {
      c.home = true; c.pop = 1
      feel.ring(x, y, { color: '#59f09a', r: 86, width: 7, life: 26 }); dust(x, y + 42, undefined, 16); feel.knock(0.7)
      sfx.beep({ freq: 88, type: 'sine', dur: 0.16, gain: 0.16, sweep: -40 }); sfx.noise({ dur: 0.09, gain: 0.05, filterFreq: 420 })
      sfx.beep({ freq: 523, type: 'sine', dur: 0.12, gain: 0.045, delay: 0.05 }); sfx.beep({ freq: 784, type: 'sine', dur: 0.2, gain: 0.045, delay: 0.13 }); sfx.buzz(12)
    }
    if (!s.won) return
    man.cheer = 1; man.push = 0; queue = []; path = []
    sfx.win()
    crates.forEach((o, i) => { if (o !== c) feel.ring((o.x + 0.5) * T, (o.y + 0.5) * T, { color: '#59f09a', r: 70, width: 5, life: 26 + i * 4 }) })
  }

  // What comes next: what was pressed, the way to a tapped spot, what is held down.
  const next = () => {
    if (host.current.away || host.current.play.won) { queue = []; path = []; return null }
    if (queue.length) return [queue.shift(), true]
    if (path.length) return [path.shift(), false]
    const held = finger?.way && performance.now() - finger.since > HELD ? finger.way : host.current.held(HELD)
    return held && held !== stuck ? [held, false] : null
  }
  const press = (way) => { if (host.current.away || host.current.play.won) return; path = []; mark = null; stuck = null; if (queue.length < 3) queue.push(way); wake() }

  /* ── Fingers ─────────────────────────────────────── */
  const down = (e) => {
    if (finger || e.button) return
    canvas.setPointerCapture?.(e.pointerId)
    finger = { id: e.pointerId, x: e.clientX, y: e.clientY, way: null, since: 0 }
    path = []; mark = null
  }
  const drag = (e) => {
    if (e.pointerId !== finger?.id) return
    const dx = e.clientX - finger.x, dy = e.clientY - finger.y, far = Math.hypot(dx, dy)
    if (far < FAR) return
    const way = wayOf(dx, dy)
    // The spot it is measured from follows the finger, so turning back is as short as setting out.
    finger.x = e.clientX - dx / far * FAR; finger.y = e.clientY - dy / far * FAR
    if (way !== finger.way) { finger.way = way; finger.since = performance.now(); press(way) }
  }
  const up = (e) => {
    if (e.pointerId !== finger?.id) return
    const { way } = finger
    finger = null
    if (!way && e.type === 'pointerup') tap(view.at(e))
  }
  // A tap: walk there, or push the crate beside the worker.
  const tap = ([px, py]) => {
    const { away, play } = host.current
    if (away || play.won) return
    const x = Math.floor(px / T), y = Math.floor(py / T), now = seen(), [mx, my] = now.player, near = Math.abs(x - mx) + Math.abs(y - my)
    if (isWall(now, x, y) || !near) return
    if (near === 1) { press(wayOf(x - mx, y - my)); return }
    const ways = boxAt(now, x, y) < 0 ? [walkTo(now, [x, y])] : Object.values(WAYS).map(([dx, dy]) => (isWall(now, x + dx, y + dy) || boxAt(now, x + dx, y + dy) >= 0 ? null : walkTo(now, [x + dx, y + dy])))
    const way = ways.filter(Boolean).sort((a, b) => a.length - b.length)[0]
    if (!way) { mark = null; sfx.beep({ freq: 105, type: 'sine', dur: 0.09, gain: 0.07, sweep: -40 }); feel.ring((x + 0.5) * T, (y + 0.5) * T, { color: '#ff8a7a', r: 34, width: 5 }); wake(); return }
    queue = []; stuck = null; path = way; mark = [x, y]; wake()
  }

  /* ── One frame ───────────────────────────────────── */
  const less = (v, dt, ms) => Math.max(0, v - (calm.matches ? 1 : dt / ms))
  const frame = (now) => {
    raf = 0
    const dt = Math.min(60, Math.max(1, now - last)), { play } = host.current
    last = now
    feel.steps(dt / (1000 / 60))
    let spare = step ? move(dt) : 0
    for (let n = 0; !step && n < 3; n++) {
      const go = next()
      if (!go) { mark = null; break }
      if (go[0] === 'undo') { host.current.onUndo(); sync(); break }
      begin(go[0], go[1], spare); spare = 0
    }
    if (!step && man.push) man.push = less(man.push, dt, 130)
    man.bump = less(man.bump, dt, 170); man.cheer = less(man.cheer, dt, 1100)
    look.dip = less(look.dip, dt, 260); look.hint = less(look.hint, dt, 900)
    for (const c of crates) c.pop = less(c.pop, dt, 300)
    draw()
    const waits = !play.won && !host.current.away && (finger?.way || host.current.held(0))
    if (step || queue.length || path.length || waits || man.push || man.bump || man.cheer || look.dip || look.hint || feel.busy || crates.some((c) => c.pop)) raf = requestAnimationFrame(frame)
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }

  /* ── The picture ─────────────────────────────────── */
  const arrow = (x, y, way) => {
    const [dx, dy] = WAYS[way], nod = calm.matches ? 0 : Math.sin(look.hint * 12) * 9 * look.hint
    ctx.save(); ctx.translate((x + 0.5) * T + dx * nod, (y + 0.5) * T + dy * nod); ctx.rotate(Math.atan2(dy, dx)); ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(-30, -9); ctx.lineTo(0, -9); ctx.lineTo(0, -25); ctx.lineTo(33, 0); ctx.lineTo(0, 25); ctx.lineTo(0, 9); ctx.lineTo(-30, 9); ctx.closePath()
    ctx.strokeStyle = 'rgba(20,10,4,0.85)'; ctx.lineWidth = 11; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#ffb52e'; ctx.fill()
    ctx.restore()
  }
  function draw() {
    if (!view || !crates.length && !known) return
    const { hall, hint, won, level } = host.current.play, k = canvas.width / view.w
    if (k !== scale) { scale = k; canvas.dataset.k = k }
    view.stamp(ctx, 'hall', `${hall} ${side}`, (g) => paintHall(g, view, room, hall))
    feel.before(ctx, view)
    for (const c of crates) if (c.home) paintPlace(ctx, c.x * T, c.y * T, hall, true)
    if (mark) { ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc((mark[0] + 0.5) * T, (mark[1] + 0.5) * T, 22, 0, 7); ctx.stroke() }
    const [bx, by] = WAYS[man.way], bump = Math.sin(man.bump * Math.PI) * 7, hop = man.cheer && !calm.matches ? Math.abs(Math.sin(man.cheer * Math.PI * 3)) * 15 * man.cheer : 0
    const stride = step && !(step.wait > 0) && !calm.matches ? step.foot * 0.5 + Math.min(1, step.t) * 0.5 : null
    const all = crates.map((c, i) => [c.y, () => {
      if (!c.pop) { drawCrate(ctx, stamp, HALLS[hall].crate, c.x * T, c.y * T, c.home, i); return }
      const s = 1 + Math.sin(c.pop * Math.PI) * 0.07
      ctx.save(); ctx.translate((c.x + 0.5) * T, (c.y + 0.5) * T); ctx.scale(s, s); drawCrate(ctx, stamp, HALLS[hall].crate, -50, -50, c.home, i); ctx.restore()
    }])
    all.push([man.y + 0.01, () => drawWorker(ctx, man.x * T + bx * bump, man.y * T + by * bump - hop, { way: won && !step ? 'down' : man.way, stride, push: won && !step ? 0 : man.push })])
    all.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint())
    if (hint?.way && !step) { const way = real(hint.way), [x, y] = side ? [level.player[1], level.player[0]] : level.player, at = [x + WAYS[way][0], y + WAYS[way][1]]; glow(ctx, (at[0] + 0.5) * T, (at[1] + 0.5) * T, 74, '#ffc04a', 0.4); arrow(...at, way) }
    feel.after(ctx)
    if (look.dip) { ctx.fillStyle = `rgba(6,6,12,${look.dip * 0.85})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  // A quick swipe is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events still come through.
  const still = (e) => { if (e.cancelable) e.preventDefault() }
  const heard = [['pointerdown', down], ['pointermove', drag], ['pointerup', up], ['pointercancel', up]]
  heard.forEach(([what, does]) => canvas.addEventListener(what, does))
  canvas.addEventListener('touchstart', still, { passive: false })
  return {
    sync, press, wake,
    wayOnStage: (way) => real(way),
    close() { cancelAnimationFrame(raf); view?.stop(); heard.forEach(([what, does]) => canvas.removeEventListener(what, does)); canvas.removeEventListener('touchstart', still) },
  }
}

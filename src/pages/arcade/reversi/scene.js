// Reversi on its place: a slab of jade in a koi pond. It draws what the page
// tells it and moves the stones there; it decides nothing.
//
//   const scene = makeScene(canvas, BOX)
//   scene.set({ game, board, move, legal, mine, thrown, over })    move.id grows with every move; a smaller one: moves were taken back
//   scene.think(i)    the computer looks at square i, null: it is done
//   scene.point({ x, y, spot, down, by })    where the player points
//
// In a room (components/play) the slab lies on the table of the room: `bare` leaves the
// pond out, `you` is the side at the bottom, `plate` how high its name stands, in px, or a function that measures it.
import makeBakery from '../../../components/arcade/tabletop/bakery'
import makeStage from '../../../components/arcade/tabletop/stage'
import { TAU, calm, chance, drop, inOut, keyMark, lively, soft, tight } from '../../../components/arcade/tabletop/kit'
import { lotus, makeDragonfly, makeKoi } from './creatures'
import { BLACK, EMPTY, N, WHITE } from './engine'
import * as paint from './paint'
import * as sounds from './sounds'

export const DROP_MS = 150 // a stone from the hand to the slab
const STEP_MS = 55, TURN_MS = 330 // the next stone of a row turns so much later; one turn
const { RIM, STONE, TURNS } = paint
export const BOX = { x: -RIM, y: -RIM, w: N + RIM * 2, h: N + RIM * 2 }

const mid = (i) => [(i % N) + 0.5, Math.floor(i / N) + 0.5]

export default function makeScene(canvas, box, { bare = false, you = BLACK, plate: name = 118 } = {}) {
  const bakery = makeBakery(() => new Worker(new URL('./bake.worker.js', import.meta.url), { type: 'module' }), paint, 'reversi')
  const pics = {} // what the worker has painted so far

  const stones = new Array(N * N).fill(null) // { side, kind, fall, turns, hop, tilt }
  let leaving = [], rings = [], shown = {}, state = null, point = null, quiet = 0, ghost = 0
  let ground = null, slab = null, rest = null, lain = null, heaps = {}, flower = null, bloom = 0, net = null, spots = {}
  const koi = [makeKoi(0, 0.4, 0.3, 0.1), makeKoi(1, 2.7, 0.24, -0.35), makeKoi(2, 4.6, -0.27, 0.3), makeKoi(0, 5.6, 0.2, 0.5)]
  const fly = makeDragonfly()

  /* ── what stands still ─────────────────────────────────────── */
  const paintGround = (view) => {
    const [c, g] = stage.layer(view.w, view.h)
    g.translate(-view.left, -view.top)
    if (bare) { /* the table of the room is under it */ } else if (pics.pond) { g.imageSmoothingQuality = 'high'; g.drawImage(pics.pond, view.left, view.top, view.w, view.h) } else {
      const f = g.createLinearGradient(view.left, view.top, view.right, view.bottom)
      f.addColorStop(0, '#2f8f95'); f.addColorStop(1, '#0b4a58')
      g.fillStyle = f
      g.fillRect(view.left, view.top, view.w, view.h)
    }
    // The slab stands on the ground of the pond and keeps the sun off it.
    g.shadowColor = bare ? 'rgb(18 7 0 / 0.8)' : 'rgb(0 20 28 / 0.75)'
    g.shadowBlur = 0.55 * view.k
    g.shadowOffsetX = 0.3 * view.k
    g.shadowOffsetY = 0.38 * view.k
    g.fillStyle = '#04333a'
    g.beginPath(); g.roundRect(-RIM, -RIM, N + RIM * 2, N + RIM * 2, 0.3); g.fill()
    ground = c
  }
  const paintSlab = (view) => {
    const size = N + RIM * 2, [c, g] = stage.layer(size, size)
    g.translate(RIM, RIM)
    if (pics.slab) { g.imageSmoothingQuality = 'high'; g.drawImage(pics.slab, -RIM, -RIM, size, size) } else { g.fillStyle = '#1b6b54'; g.beginPath(); g.roundRect(-RIM, -RIM, size, size, 0.3); g.fill() }
    const thin = Math.max(0.014, 1.1 / view.k)
    // Cut lines with a thread of gold in them.
    for (const [color, wide, shift] of [['rgb(1 20 15 / 0.62)', thin * 2.6, 0], ['rgb(190 255 214 / 0.2)', thin, thin * 1.7], ['rgb(226 186 104 / 0.74)', thin, 0]]) {
      g.strokeStyle = color
      g.lineWidth = wide
      g.beginPath()
      for (let i = 0; i <= N; i++) { g.moveTo(i + shift, shift); g.lineTo(i + shift, N + shift); g.moveTo(shift, i + shift); g.lineTo(N + shift, i + shift) }
      g.stroke()
    }
    for (const [x, y] of [[2, 2], [6, 2], [2, 6], [6, 6]]) { g.fillStyle = 'rgb(1 20 15 / 0.7)'; g.beginPath(); g.arc(x, y, 0.085, 0, TAU); g.fill(); g.fillStyle = '#e6bd68'; g.beginPath(); g.arc(x, y, 0.058, 0, TAU); g.fill() }
    g.font = '600 0.19px "Work Sans", sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let i = 0; i < N; i++) for (const [t, x, y] of [['abcdefgh'[i], i + 0.5, -0.3], [`${i + 1}`, -0.3, i + 0.5]]) {
      g.fillStyle = 'rgb(0 16 12 / 0.75)'; g.fillText(t, x - 0.008, y - 0.008)
      g.fillStyle = '#efd08c'; g.fillText(t, x + 0.004, y + 0.006)
    }
    slab = c
    lain = null
  }
  // The net of light, one tile larger than the stage: it is only pushed along.
  const NET = 3.1
  const paintNet = (view) => {
    if (!pics.net) return
    const px = Math.round(Math.min(view.k, 60) * NET), c = document.createElement('canvas'), many = [Math.ceil(view.w / NET) + 1, Math.ceil(view.h / NET) + 1]
    c.width = px * many[0]
    c.height = px * many[1]
    const g = c.getContext('2d')
    for (let i = 0; i < many[0]; i++) for (let j = 0; j < many[1]; j++) g.drawImage(pics.net, i * px, j * px, px, px)
    net = { c, w: many[0] * NET, h: many[1] * NET }
  }
  // The slab with every stone that lies still on it.
  const paintRest = (still) => {
    const size = N + RIM * 2
    if (!rest || rest.width !== slab.width) { rest = document.createElement('canvas'); rest.width = rest.height = slab.width }
    const g = rest.getContext('2d'), k = slab.width / size
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, rest.width, rest.height)
    g.drawImage(slab, 0, 0)
    g.setTransform(k, 0, 0, k, RIM * k, RIM * k)
    for (const p of still) drop(g, p.x, p.y, 0)
    for (const p of still) face(g, p.side, p.s.kind, p.x, p.y, 1)
  }
  const paintFlower = () => {
    const [c, g] = stage.layer(1.3, 1.3)
    lotus(g, 0.65, 0.65, 1.1, bloom)
    flower = c
    flower.at = bloom
  }

  // Where the bowls, the pads and the lotus are: beside the board, or above and below it.
  const arrange = (view) => {
    const edge = N + RIM
    if (bare) {
      const side = -RIM - view.left, plate = (name.call ? name() : name) * view.dot, r = Math.min(1.05, side * 0.36, (view.h - plate) * 0.3)
      spots = { bowls: view.wide && side > 1.4 && r > 0.45 ? { [3 - you]: [view.left + side / 2, view.top + plate + r + 0.25, r], [you]: [view.right - side / 2, view.bottom - plate - r - 0.25, r] } : {}, pads: [], flower: null }
      return
    }
    if (view.wide) {
      const side = -RIM - view.left, r = Math.min(1.05, side * 0.42), plate = (name.call ? name() : name) * view.dot
      spots = {
        bowls: side > 1.1 ? { [WHITE]: [view.left + side / 2, view.top + plate + r + 0.25, r], [BLACK]: [view.right - side / 2, view.bottom - plate - r - 0.25, r] } : {},
        pads: side > 0.8 ? [[view.right - side * 0.36, view.top + 0.75, Math.min(2.1, side * 0.86), 0, 0.5], [view.right - side * 0.86, view.top + 0.2, Math.min(1.3, side * 0.5), 2, 2.4], [view.left + side * 0.34, view.bottom - 0.55, Math.min(2, side * 0.85), 1, 3.6], [view.left + side * 0.95, view.bottom - 1.5, Math.min(1.1, side * 0.45), 0, 5.2]] : [],
        flower: side > 1.1 ? [view.right - side * 0.36, view.top + 0.8] : null,
        way: [N / 2, N / 2, Math.max(N / 2 + RIM + side * 0.48, 3), N / 2 - 0.6],
      }
    } else {
      const high = -RIM - view.top, r = Math.min(0.95, high * 0.44)
      spots = {
        bowls: high > 0.7 ? { [WHITE]: [view.right - r - 0.3, view.top + high * 0.52, r], [BLACK]: [view.right - r - 0.3, edge + high * 0.5, r] } : {},
        pads: high > 0.7 ? [[view.right - r * 2 - 1.15, view.bottom - high * 0.34, Math.min(1.7, high * 0.95), 0, 0.5], [view.right - r * 2 - 1.3, view.top + 0.16, Math.min(1.2, high * 0.7), 2, 2.4]] : [],
        flower: high > 1.1 ? [view.right - r * 2 - 1.15, view.bottom - high * 0.36] : null,
        way: [N / 2, N / 2, N / 2 - 0.5, N / 2 + RIM + high * 0.5],
      }
    }
    const home = spots.bowls[WHITE] ?? [view.right - 0.8, view.top + 0.35, 0.3]
    fly.home = view.wide ? [home[0] + home[2] * 0.62, home[1] - home[2] * 0.72, 2.5] : [home[0] - home[2] * 0.72, home[1] + home[2] * 0.3, -0.55]
    if (!state?.thinking) fly.sit(...fly.home)
  }

  const order = (view) => {
    const px = Math.max(48, Math.min(160, Math.ceil(view.k / 16) * 16)), low = Math.min(px, 104)
    const kinds = [0, 1.7, 3.1], half = Math.min(56, view.k / 2), w = Math.ceil(view.w * half / 8) * 8, h = Math.ceil(view.h * half / 8) * 8
    const list = [
      ...kinds.flatMap((off, n) => [[`face${BLACK}${n}`, ['stone', px, 0, 0, off]], [`face${WHITE}${n}`, ['stone', px, Math.PI, 0, off]]]),
      ['slab', ['slab', Math.round(Math.min(96, view.k) / 8) * 8]],
      ...(bare ? [] : [['pond', ['pond', w, h, Math.round(w / view.w * 100) / 100, Math.round(view.left * 100) / 100, Math.round(view.top * 100) / 100]],
      ['net', ['net', 256]]]),
      ['bowl', ['bowl', 192]],
      ...(bare ? [] : [0, 1, 2].map((n) => [`pad${n}`, ['pad', 192, n]])),
      ...(bare ? [] : [0, 1, 2].map((n) => [`koi${n}`, ['koi', 210, n]])),
      ...Array.from({ length: 8 }, (_, w) => [`turn${w}`, ['turning', low, w]]),
    ]
    const names = new Map(list.map(([as, how]) => [JSON.stringify(how), as]))
    bakery.bake(list.map(([, how]) => how), (_, c, key) => {
      const as = names.get(key)
      if (!as) return
      pics[as] = c
      if (as.startsWith('face')) lain = null
      if (as === 'pond') paintGround(stage.view)
      if (as === 'slab') paintSlab(stage.view)
      if (as === 'net') paintNet(stage.view)
      stage.wake()
    })
  }
  let waiting = 0
  const sized = (view) => {
    queueMicrotask(() => { // stage exists by then
      paintGround(view); paintSlab(view); paintNet(view); arrange(view)
      flower = null
      clearTimeout(waiting)
      if (!Object.keys(pics).length) order(view); else waiting = setTimeout(() => order(stage.view), 160)
      stage.wake()
    })
  }

  /* ── stones ────────────────────────────────────────────────── */
  const face = (g, side, kind, x, y, s) => {
    const pic = pics[`face${side}${kind}`]
    if (pic) { g.drawImage(pic, x - s / 2, y - s / 2, s, s); return }
    const r = STONE.a * s, f = g.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r)
    f.addColorStop(0, side === BLACK ? '#6b7683' : '#fffaf0'); f.addColorStop(1, side === BLACK ? '#1d232b' : '#cfc0a8')
    g.fillStyle = f
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
  }
  // `p` 0..1 is how far the turn from `from` to the other side has come, over
  // the edge that looks towards `dir`.
  const turned = (g, from, kind, dir, p, x, y, s) => {
    const n = Math.round(p * (TURNS + 1))
    if (n <= 0 || n > TURNS) { face(g, n <= 0 ? from : 3 - from, kind, x, y, s); return }
    const pic = pics[`turn${from === BLACK ? (dir + 4) % 8 : dir}`]
    if (pic) { const at = from === BLACK ? n - 1 : TURNS - n, cut = pic.height; g.drawImage(pic, at * cut, 0, cut, cut, x - s / 2, y - s / 2, s, s); return }
    g.save(); g.translate(x, y); g.rotate(dir * Math.PI / 4); g.scale(Math.abs(Math.cos(p * Math.PI)) + 0.12, 1); g.rotate(-dir * Math.PI / 4)
    face(g, p < 0.5 ? from : 3 - from, kind, 0, 0, s)
    g.restore()
  }
  // Where a stone is at this moment: its height above the slab and its turn.
  const poseOf = (s, t) => {
    const pose = { z: 0, side: s.side, p: 0, dir: 0, show: true }
    if (s.fall !== null) {
      const p = (t - s.fall) / DROP_MS
      if (p < 0) { pose.show = false; return pose }
      if (p < 1) pose.z = 1.05 * (1 - p * p)
      else if (p < 1.7) pose.z = 0.09 * Math.sin((p - 1) / 0.7 * Math.PI)
      else s.fall = null
    }
    if (s.turns.length) {
      let turn = s.turns[0]
      while (s.turns.length && t >= turn.at + TURN_MS) { s.turns.shift(); turn = s.turns[0] }
      if (turn) {
        const p = (t - turn.at) / TURN_MS
        pose.side = turn.from
        if (p > 0) { pose.p = inOut(p); pose.dir = turn.dir; pose.z = Math.max(pose.z, 0.5 * Math.sin(p * Math.PI)) }
      }
    }
    if (s.hop !== null) {
      const p = (t - s.hop) / 300
      if (p > 1) s.hop = null
      else if (p > 0) pose.z = Math.max(pose.z, 0.3 * Math.sin(p * Math.PI))
    }
    return pose
  }
  const newStone = (side, i, fall = null) => ({ side, kind: Math.floor(chance(i) * 3), fall, turns: [], hop: null, tilt: 0 })

  // A new game: everything goes back into the bowls, then the first four are laid.
  const deal = (next, first) => {
    const t = stage.clock, old = stones.map((s, i) => (s ? { ...s, i } : null)).filter(Boolean)
    leaving = []
    if (!first && old.length && !calm.matches) {
      leaving = old.map((s) => ({ ...s, at: t + chance(s.i + 3) * 170, x: mid(s.i)[0], y: mid(s.i)[1] }))
      sounds.sweep(old.length)
    }
    // Into a match that is going on in a room: the stones lie there already.
    const late = first ? 120 : leaving.length ? 330 : 0, there = bare && first && !!next.move
    for (let i = 0, n = 0; i < stones.length; i++) {
      stones[i] = next.board[i] === EMPTY ? null : newStone(next.board[i], i, there || calm.matches ? null : t + late + n * 90)
      if (stones[i]) { if (!first) sounds.put(next.board[i] === WHITE, (late + n * 90 + DROP_MS) / 1000); n++ }
    }
    quiet = there ? t : t + late + 420
    bloom = 0; flower = null
  }
  // A move: the stone falls, a wave runs out from it and turns the rows.
  const play = (next) => {
    const t = stage.clock, { who, i, flips } = next.move, [x, y] = mid(i), still = calm.matches
    const begin = Math.max(t, stones[i] ? 0 : t)
    stones[i] = newStone(who, i, still ? null : begin)
    sounds.put(who === WHITE, still ? 0 : DROP_MS / 1000)
    let end = begin + (still ? 0 : DROP_MS)
    flips.forEach((f) => {
      const [fx, fy] = mid(f), far = Math.max(Math.abs(fx - x), Math.abs(fy - y)), s = stones[f] ??= newStone(3 - who, f)
      const from = s.side
      s.side = who
      if (still) return
      const at = Math.max(begin + DROP_MS * 0.8 + (far - 1) * STEP_MS, s.turns.length ? s.turns.at(-1).at + TURN_MS : 0)
      s.turns.push({ at, from, dir: ((Math.round(Math.atan2(fy - y, fx - x) / (Math.PI / 4)) % 8) + 8) % 8 })
      sounds.turn(far - 1, who === WHITE, (at - t + TURN_MS * 0.92) / 1000)
      end = Math.max(end, at + TURN_MS)
    })
    quiet = end
    if (!still && !bare) { rings.push({ at: begin + DROP_MS, x, y, force: Math.min(1, 0.4 + flips.length * 0.12) }); koi.forEach((k) => { if (flips.length > 3) k.fright() }) }
  }

  const set = (next) => {
    state = next
    if (shown.game !== next.game) deal(next, shown.game === undefined)
    else if (next.move && !(next.move.id <= shown.move)) play(next)
    if (stones.some((s, i) => (s?.side ?? EMPTY) !== next.board[i])) for (let i = 0; i < stones.length; i++) stones[i] = next.board[i] === EMPTY ? null : newStone(next.board[i], i)
    if (next.over && !shown.over) {
      const from = next.move ? mid(next.move.i) : [N / 2, N / 2], t = Math.max(stage.clock, quiet) + 220
      if (!calm.matches) stones.forEach((s, i) => { if (s && s.side === next.over.winner) s.hop = t + Math.hypot(mid(i)[0] - from[0], mid(i)[1] - from[1]) * 62 })
      quiet = t + 900
    }
    shown = { game: next.game, move: next.move?.id, over: next.over }
    if (!next.thinking && fly.home) fly.sit(...fly.home)
    stage.wake()
  }

  /* ── every frame ───────────────────────────────────────────── */
  const water = (g, view, t, dt, alive) => {
    if (bare) g.clearRect(view.left, view.top, view.w, view.h)
    g.drawImage(ground, view.left, view.top, view.w, view.h)
    if (bare) return false
    const long = view.wide ? 1.75 : 1.5, [cx, cy, a, b] = spots.way
    const some = view.wide && -RIM - view.left < 0.9 ? 2 : 4
    for (let i = 0; i < some; i++) {
      const k = koi[i]
      if (alive) k.move(dt)
      k.lay(cx, cy, a, b, long)
      k.shadow(g, long, 0.2, 0.28)
    }
    for (let i = 0; i < some; i++) koi[i].draw(g, pics[`koi${koi[i].coat}`], long, view)
    if (net) {
      g.globalCompositeOperation = 'lighter'
      const back = (v, size) => ((v % size) + size) % size - size
      for (const [dx, dy, size, alpha] of [[t * 0.00009, t * 0.00006, 1, 0.17], [-t * 0.00007, t * 0.00008, 1.37, 0.14]]) {
        g.globalAlpha = alpha
        g.drawImage(net.c, view.left + back(dx, NET * size), view.top + back(dy, NET * size), net.w * size, net.h * size)
      }
      g.globalAlpha = 1
      g.globalCompositeOperation = 'source-over'
    }
    // The blow of a stone runs on through the water, in rings around it.
    rings = rings.filter((r) => t - r.at < 2300)
    for (const r of rings) for (let n = 0; n < 4; n++) {
      const p = (t - r.at - n * 130) / 1500
      if (p <= 0 || p >= 1) continue
      const d = 1.5 + p * 9.5, fade = (1 - p) ** 1.3 * r.force * (1 - n * 0.17)
      for (const [color, off, wide] of [['rgb(0 44 56 / 0.42)', 0.07, 0.13], ['rgb(222 255 250 / 0.6)', 0, 0.05]]) {
        g.globalAlpha = fade
        g.strokeStyle = color
        g.lineWidth = wide * (1 + p)
        g.beginPath(); g.arc(r.x + off, r.y + off, d, 0, TAU); g.stroke()
      }
      g.globalAlpha = 1
    }
    for (const [i, [x, y, size, kind, a]] of spots.pads.entries()) {
      const pic = pics[`pad${kind}`]
      if (!pic) continue
      let push = 0
      for (const r of rings) { const p = (t - r.at) / 1500; if (p > 0 && p < 1) push += Math.sin(p * Math.PI * 3) * (1 - p) * r.force }
      const turn = a + (alive ? Math.sin(t * 0.0004 + i * 2) * 0.035 : 0) + push * 0.05
      g.globalAlpha = 0.42
      g.drawImage(tight, x - size * 0.5 + 0.16, y - size * 0.5 + 0.22, size, size)
      g.globalAlpha = 1
      g.save(); g.translate(x, y); g.rotate(turn); const s = size * (1 + push * 0.02); g.drawImage(pic, -s / 2, -s / 2, s, s); g.restore()
    }
    if (spots.flower) {
      const open = state.over?.winner === BLACK && (calm.matches || t > quiet - 900) ? 1 : 0.12, was = bloom
      bloom += (open - bloom) * (calm.matches ? 1 : 1 - 0.9975 ** dt)
      if (Math.abs(open - bloom) < 0.004) bloom = open
      if (!flower || Math.abs(flower.at - bloom) > 0.004) paintFlower()
      const size = Math.min(1.3, spots.pads[0][2] * 0.78)
      g.globalAlpha = 0.5; g.drawImage(soft, spots.flower[0] - size * 0.34, spots.flower[1] - size * 0.3, size * 0.8, size * 0.8); g.globalAlpha = 1
      g.drawImage(flower, spots.flower[0] - size / 2, spots.flower[1] - size / 2, size, size)
      return was !== bloom
    }
    return false
  }

  const bowls = (out) => {
    for (const side of [WHITE, BLACK]) {
      const at = spots.bowls[side]
      if (!at || !pics.bowl) continue
      const [bx, by, r] = at, left = Math.max(0, 30 - (state.thrown[side] ?? 0)), size = r * 0.66, wide = r * 2.9
      const key = `${left} ${r} ${!!pics[`face${side}2`]} ${!!pics.turn7}`
      if (heaps[side]?.key === key) { out.drawImage(heaps[side].c, bx - wide / 2, by - wide / 2, wide, wide); continue }
      const [c, g] = stage.layer(wide, wide), x = wide / 2, y = wide / 2
      heaps[side] = { key, c }
      g.globalAlpha = 0.75; g.drawImage(soft, x - r * 1.15 + 0.12, y - r * 1.15 + 0.17, r * 2.55, r * 2.55); g.globalAlpha = 1
      g.drawImage(pics.bowl, x - r, y - r, r * 2, r * 2)
      // As full as there are stones left to lay.
      for (let i = 0, many = Math.ceil(left * 0.6); i < many; i++) {
        const ring = (i < 9 ? 0.5 : i < 14 ? 0.31 : 0.13) * (0.82 + chance(i + side * 40) * 0.36), a = (i < 9 ? i / 9 : i < 14 ? i / 5 : i / 4) * TAU + chance(i * 3 + side * 9) * 0.7
        const px = x + Math.cos(a) * r * ring, py = y + Math.sin(a) * r * ring
        g.globalAlpha = 0.7; g.drawImage(soft, px - size * 0.5 + 0.04, py - size * 0.5 + 0.06, size * 1.08, size * 1.08); g.globalAlpha = 1
        turned(g, side, i % 3, Math.floor(chance(i + 7) * 8), chance(i + 2) < 0.6 ? 0.09 : 0.17, px, py, size)
      }
      out.drawImage(c, bx - wide / 2, by - wide / 2, wide, wide)
    }
  }

  const draw = (g, view, t, dt) => {
    if (!state || !ground) return null
    const alive = lively()
    let busy = water(g, view, t, dt, alive)
    bowls(g)

    const open = state.mine && t >= quiet, aim = state.mine && point && point.spot >= 0 ? state.legal.find((m) => m.i === point.spot) : null
    const gains = new Set(aim?.flips), up = [], still = []
    let lies = ''
    stones.forEach((s, i) => {
      if (!s) return
      const pose = poseOf(s, t), want = gains.has(i) ? 1 : 0
      if (s.tilt !== want) { s.tilt = calm.matches ? want : s.tilt + Math.sign(want - s.tilt) * Math.min(Math.abs(want - s.tilt), dt / 110); busy = true }
      if (s.fall !== null || s.turns.length || s.hop !== null) busy = true
      if (!pose.show) return
      const [x, y] = mid(i)
      if (s.tilt > 0 && pose.p === 0) {
        const [ax, ay] = aim ? mid(aim.i) : [x - 1, y]
        pose.dir = aim ? ((Math.round(Math.atan2(y - ay, x - ax) / (Math.PI / 4)) % 8) + 8) % 8 : s.lean ?? 0
        s.lean = pose.dir
        pose.p = s.tilt * 0.17
        pose.z = Math.max(pose.z, s.tilt * 0.1)
      }
      pose.s = s; pose.x = x; pose.y = y; pose.gain = want
      if (pose.p === 0 && pose.z === 0) { still.push(pose); lies += i * 3 + pose.side + ' ' } else up.push(pose)
    })
    if (lies !== lain) { paintRest(still); lain = lies }
    g.drawImage(rest, -RIM, -RIM, N + RIM * 2, N + RIM * 2)

    // Where you may play: grains of gold let into the jade.
    ghost = open ? Math.min(1, ghost + dt / 170) : 0
    if (open && ghost < 1) busy = true
    if (open) for (const m of state.legal) {
      if (m === aim) continue
      const [x, y] = mid(m.i), s = ghost * (alive ? 1 + 0.07 * Math.sin(t * 0.0032 + x + y) : 1)
      const f = g.createRadialGradient(x, y, 0, x, y, 0.34 * s)
      f.addColorStop(0, 'rgb(255 214 120 / 0.55)'); f.addColorStop(1, 'rgb(255 214 120 / 0)')
      g.fillStyle = f; g.beginPath(); g.arc(x, y, 0.34 * s, 0, TAU); g.fill()
      g.fillStyle = 'rgb(20 30 10 / 0.6)'; g.beginPath(); g.arc(x + 0.012, y + 0.02, 0.135 * s, 0, TAU); g.fill()
      g.fillStyle = '#ffd36e'; g.beginPath(); g.arc(x, y, 0.125 * s, 0, TAU); g.fill()
      g.fillStyle = 'rgb(255 250 226 / 0.85)'; g.beginPath(); g.arc(x - 0.035, y - 0.045, 0.04 * s, 0, TAU); g.fill()
    }

    for (const p of up) drop(g, p.x, p.y, p.z)
    up.sort((a, b) => a.z - b.z)

    // The last stone laid lies in a ring of gold.
    if (state.move && t >= quiet - 200 && stones[state.move.i]) {
      const [x, y] = mid(state.move.i)
      g.strokeStyle = 'rgb(20 24 8 / 0.55)'; g.lineWidth = 0.07; g.beginPath(); g.arc(x, y, 0.464, 0, TAU); g.stroke()
      g.strokeStyle = '#ffd778'; g.lineWidth = 0.042; g.beginPath(); g.arc(x, y, 0.464, 0, TAU); g.stroke()
    }
    for (const p of up) {
      const s = 1 + p.z * 0.26, x = p.x, y = p.y
      if (p.p > 0) turned(g, p.side, p.s.kind, p.dir, p.p, x, y, s); else face(g, p.side, p.s.kind, x, y, s)
    }

    // The stone in your hand over the square you point at.
    if (aim) {
      const [x, y] = mid(aim.i), z = (point.down ? 0.24 : 0.42) + (alive ? Math.sin(t * 0.005) * 0.025 : 0)
      drop(g, x, y, z)
      g.globalAlpha = 0.93
      face(g, you, 0, x, y, 1 + z * 0.26)
      g.globalAlpha = 1
      if (alive) busy = true
    }
    if (point?.by === 'keys') {
      keyMark(g, ...mid(point.spot))
    }

    leaving = leaving.filter((s) => t < s.at + 420)
    for (const s of leaving) {
      busy = true
      const p = Math.max(0, Math.min(1, (t - s.at) / 400)), e = inOut(p), home = spots.bowls[s.side], [hx, hy] = home ?? (s.side === you ? [N / 2, view.bottom + 1] : [N / 2, view.top - 1])
      const x = s.x + (hx - s.x) * e, y = s.y + (hy - s.y) * e, z = Math.sin(p * Math.PI) * 0.9, size = 1 + (home ? (home[2] * 0.74 - 1) * e : 0)
      drop(g, x, y, z, size)
      face(g, s.side, s.kind, x, y, size * (1 + z * 0.2))
    }

    if (bare) return busy ? 'all' : alive && open ? 'some' : null
    if (rings.length) busy = true
    if (!calm.matches) { fly.move(dt); if (fly.busy) busy = true }
    const size = view.wide ? 1.12 : 1.25
    fly.shadow(g, size)
    fly.draw(g, size, t)
    return busy ? 'all' : alive ? 'some' : null
  }

  const stage = makeStage(canvas, box, { sized, draw })
  return {
    stage,
    set,
    get pointed() { return point?.by },
    point(p) { point = p; stage.wake() },
    think(i) { if (calm.matches) return; if (i === null) fly.sit(...fly.home); else fly.fly(...mid(i)); stage.wake() },
    close() { clearTimeout(waiting); stage.close(); bakery.close() },
  }
}

// The tube: a corridor of glass with a hot far end. The rules know lanes and
// depth only, so each level can have a shape of its own.
//
//   const tube = makeTube(level, view)
//   tube.at(p, z)        where lane p (also between two lanes) is at depth z
//   tube.frame(p, z)     the same with the direction along the lane's floor
//                        (tx, ty), into the tube (nx, ny) and half its width
//   tube.lane(g, p, a, b)     the path of a lane from depth a to b
//   tube.toward(x, y)    the lane that lies in the direction of a spot
//   paintTube(g, view, tube)  all that stands still
//   beam(ctx, color, width, path)   a line of light
import { glow } from '../../../components/arcade/canvasArt'
import { LANES, lap } from './rules.js'

export const SIZE = 600, MID = SIZE / 2
const ROUND = 224

const corner = (n, turn, soft) => (a) => { const w = (Math.PI * 2) / n, d = ((((a + turn) % w) + w) % w) - w / 2; return (1 - soft) * (Math.cos(w / 2) / Math.cos(d)) + soft }
const SHAPES = [ // the distance from the middle for each direction, and where the far end lies
  { r: () => 1, far: [0, 18] },
  { r: (a) => 0.9 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2, far: [0, -34] },
  { r: (a) => 0.9 + 0.17 * Math.cos(4 * a), far: [0, 0] },
  { r: corner(3, Math.PI / 2, 0.42), far: [0, 40], big: 1.12, down: 26 },
  { r: (a) => 0.89 + 0.12 * Math.sin(8 * a), far: [0, 0] },
  { r: (a) => 0.6 + 0.42 * Math.cos(a) ** 2, far: [0, -46], tall: 1.14 },
  { r: corner(4, 0, 0.12), far: [0, 30], big: 1.1 },
]
export const COLORS = [ // the lines, their light on the rim, the far end
  ['#2f7dff', '#a8ccff', '#ff3a22'], ['#b04cff', '#e6c4ff', '#ffab2e'], ['#00c8b4', '#a6fff2', '#ff3a92'],
  ['#ff4632', '#ffc4b4', '#3a9cff'], ['#f0ae14', '#ffecae', '#8a4cff'], ['#3cd45a', '#c6ffc8', '#ff5426'],
]
const deep = (z) => (z <= 1 ? 0.09 + 0.91 * (0.55 * z + 0.45 * z * z) : 1 + (z - 1) * 1.3)

export default function makeTube(level, view) {
  const { r, far, big = 1, down = 0, tall = 1 } = SHAPES[(level - 1) % SHAPES.length], colors = COLORS[(level - 1) % COLORS.length]
  const wide = Math.max(1, Math.min(1.42, (view.w - 96) / (ROUND * 2 + 60))) * big, high = Math.max(1, Math.min(1.16, (view.h - 110) / (ROUND * 2 + 60))) * big * tall
  const spots = Array.from({ length: 721 }, (_, i) => { const a = (i / 720) * Math.PI * 2 - Math.PI / 2, d = r(a) * ROUND; return [MID + Math.cos(a) * d * wide, MID + down + Math.sin(a) * d * high] })
  // The lanes are equally wide: the way round is cut into equal pieces.
  const way = [0]; for (let i = 1; i < spots.length; i++) way.push(way[i - 1] + Math.hypot(spots[i][0] - spots[i - 1][0], spots[i][1] - spots[i - 1][1]))
  const edges = Array.from({ length: LANES }, (_, j) => { const want = ((j + 0.5) / LANES) * way[720], i = way.findIndex((d) => d >= want), t = (want - way[i - 1]) / (way[i] - way[i - 1]); return [0, 1].map((k) => spots[i - 1][k] + (spots[i][k] - spots[i - 1][k]) * t) })
  const vx = MID + far[0], vy = MID + down + far[1]
  const rim = (p) => { const i = Math.floor(p + 0.5), t = p + 0.5 - i, a = edges[lap(i - 1)], b = edges[lap(i)]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
  const at = (p, z) => { const [x, y] = rim(p), k = deep(z); return [vx + (x - vx) * k, vy + (y - vy) * k] }
  const ways = Array.from({ length: LANES * 4 }, (_, i) => { const [x, y] = rim(i / 4); return Math.atan2(y - MID - down, x - MID) })
  return {
    vx, vy, colors, at,
    frame(p, z) {
      const [ax, ay] = at(p - 0.5, z), [bx, by] = at(p + 0.5, z), long = Math.hypot(bx - ax, by - ay) || 1, x = (ax + bx) / 2, y = (ay + by) / 2, tx = (bx - ax) / long, ty = (by - ay) / long, side = Math.sign(-ty * (vx - x) + tx * (vy - y)) || 1
      return { x, y, tx, ty, nx: -ty * side, ny: tx * side, half: long / 2 }
    },
    lane(g, p, a, b) { g.beginPath(); for (const [q, z] of [[p - 0.5, a], [p + 0.5, a], [p + 0.5, b], [p - 0.5, b]]) g.lineTo(...at(q, z)); g.closePath() },
    ring(g, z) { for (let j = 0; j < LANES; j++) g[j ? 'lineTo' : 'moveTo'](...at(j + 0.5, z)); g.closePath() },
    toward(x, y) {
      if (Math.hypot(x - MID, y - MID - down) < 26) return null
      const a = Math.atan2(y - MID - down, x - MID); let best = 9, lane = 0
      ways.forEach((w, i) => { const d = Math.abs(((a - w + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (d < best) { best = d; lane = i / 4 } })
      return lane
    },
  }
}

export function beam(ctx, color, width, path) {
  const was = ctx.globalAlpha
  ctx.strokeStyle = color; ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath(); path(ctx)
  ctx.globalAlpha = was * 0.13; ctx.lineWidth = width * 6; ctx.stroke()
  ctx.globalAlpha = was * 0.3; ctx.lineWidth = width * 2.8; ctx.stroke()
  ctx.globalAlpha = was; ctx.lineWidth = width; ctx.stroke()
}

export function paintTube(g, view, tube) {
  const [line, light, hot] = tube.colors, { vx, vy, at } = tube
  g.fillStyle = '#020207'; g.fillRect(view.left, view.top, view.w, view.h)
  g.globalCompositeOperation = 'lighter'
  glow(g, vx, vy, Math.max(view.w, view.h) * 0.72, line, 0.2)
  // The corridor goes on past the rim, towards whoever looks.
  for (const [z, a] of [[1.24, 0.24], [1.56, 0.16], [1.98, 0.1], [2.5, 0.06]]) { g.globalAlpha = a; beam(g, line, 1.2, (p) => tube.ring(p, z)) }
  for (let j = 0; j < LANES; j++) { const a = at(j + 0.5, 1), b = at(j + 0.5, 2.7), fade = g.createLinearGradient(...a, ...b); fade.addColorStop(0, `${line}66`); fade.addColorStop(1, `${line}00`); g.globalAlpha = 0.6; beam(g, fade, 1, (p) => { p.moveTo(...a); p.lineTo(...b) }) }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'
  // Glass: how bright a pane is depends on how it stands to the light above.
  g.fillStyle = '#020207'; g.beginPath(); tube.ring(g, 1); g.fill()
  g.globalCompositeOperation = 'lighter'
  for (let i = 0; i < LANES; i++) {
    const f = tube.frame(i, 1), lit = 0.5 + 0.5 * (f.nx * 0.5 + f.ny * 0.86), far = tube.frame(i, 0), pane = g.createLinearGradient(far.x, far.y, f.x, f.y), hex = (v) => Math.round(v * 255).toString(16).padStart(2, '0')
    pane.addColorStop(0, `${hot}${hex(0.5)}`); pane.addColorStop(0.16, `${hot}${hex(0.12)}`); pane.addColorStop(0.45, `${line}${hex(0.05 + lit * 0.09)}`); pane.addColorStop(1, `${line}${hex(0.12 + lit * 0.32)}`)
    tube.lane(g, i, 0, 1); g.fillStyle = pane; g.fill()
    // The reflection along one side of it.
    const gleam = g.createLinearGradient(far.x, far.y, f.x, f.y); gleam.addColorStop(0.3, 'rgba(255,255,255,0)'); gleam.addColorStop(1, `rgba(255,255,255,${0.05 + lit * 0.1})`)
    g.fillStyle = gleam; g.beginPath(); for (const [q, z] of [[i - 0.38, 0], [i - 0.2, 0], [i - 0.02, 1], [i - 0.38, 1]]) g.lineTo(...at(q, z)); g.fill()
  }
  for (const z of [0.1, 0.24, 0.4, 0.58, 0.78]) { g.globalAlpha = 0.14 + z * 0.24; beam(g, line, 0.9, (p) => tube.ring(p, z)) }
  for (let j = 0; j < LANES; j++) {
    const a = at(j + 0.5, 0), b = at(j + 0.5, 1), fade = g.createLinearGradient(...a, ...b)
    fade.addColorStop(0, hot); fade.addColorStop(0.24, `${line}99`); fade.addColorStop(1, line)
    g.globalAlpha = 0.95; beam(g, fade, 1.5, (p) => { p.moveTo(...a); p.lineTo(...b) })
  }
  g.globalAlpha = 1
  g.fillStyle = hot; g.beginPath(); tube.ring(g, 0); g.fill()
  glow(g, vx, vy, 74, hot, 1); glow(g, vx, vy, 26, '#ffffff', 0.9)
  beam(g, line, 4, (p) => tube.ring(p, 1)); beam(g, light, 2, (p) => tube.ring(p, 1))
  g.globalCompositeOperation = 'source-over'
}

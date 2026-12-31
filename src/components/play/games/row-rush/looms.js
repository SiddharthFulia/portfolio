// One loom on the screen: keeps what it showed last, and turns the difference to the next
// picture into something that moves. All in px of the canvas.
import { edgesOf, paintLoom } from './cloth'

const PULL_MS = 210, RISE_MS = 240, SWEEP_MS = 1300
const ease = (p) => p * p * (3 - 2 * p), out = (p) => 1 - (1 - p) ** 3
const part = (t, at, ms) => Math.max(0, Math.min(1, (t - at) / ms))

/** Where the last piece came to lie, from the picture before: it fell from there, or somebody pushed it on the way. */
function rowsMade(rules, before, now) {
  const { W, ROWS } = rules.look, many = now.rows - before.rows
  if (before.kind >= rules.look.NONE || many < 1 || many > 4) return null
  const tries = [[before.turn, before.x, before.y]]
  for (let turn = 0; turn < 4; turn++) for (let x = -2; x < W; x++) tries.push([turn, x, before.y])
  for (const [turn, x, y] of tries) {
    const w = { cells: before.cells, kind: before.kind, turn, x, y }, shape = rules.TURNS[w.kind][turn]
    if (shape.some(([cx, cy]) => x + cx < 0 || x + cx >= W || y + cy >= ROWS || (y + cy >= 0 && before.cells[(y + cy) * W + x + cx]))) continue
    const at = y + rules.depth(w), cells = before.cells.slice()
    for (const [cx, cy] of shape) if (at + cy >= 0) cells[(at + cy) * W + x + cx] = w.kind + 1
    const full = []
    for (let r = 0; r < ROWS; r++) if (cells.slice(r * W, r * W + W).every(Boolean)) full.push(r)
    if (full.length === many) return { full, cells }
  }
  return null
}

export default function makeLoom({ rules, seat, x, y, c, color, patch, calm }) {
  const { W, H, TOP, ROWS, GROUND } = rules.look
  const dark = paintLoom({ W, H, c, color }), layer = document.createElement('canvas'), g = layer.getContext('2d')
  let pale = null, key = '', last = null, wasSweep = 0
  let fell = null, rose = { at: -1e9, rows: 0 }, sweep = -1e9, thud = -1e9, struck = -1e9
  layer.width = W * c; layer.height = ROWS * c

  const paint = (cells) => {
    g.clearRect(0, 0, layer.width, layer.height)
    for (let i = 0; i < cells.length; i++) if (cells[i]) g.drawImage(patch(cells[i], edgesOf(cells, i, W)), (i % W) * c, Math.floor(i / W) * c)
  }

  return {
    seat, x, y, c, color,
    /** The place of a cell on the canvas; rows count from above the rim, as in the rules. */
    at: (cx, cy) => [x + cx * c, y + (cy - TOP) * c],
    strike(t) { struck = t },
    /** Hears of a new picture; says what happened: { pulled: { full, cells }, risen, laid }. */
    see(w, t) {
      const said = {}, now = w.cells.join('')
      if (last) {
        if (w.rows > last.rows) { said.pulled = rowsMade(rules, last, w); said.rows = w.rows - last.rows }
        const up = (w.got - last.got) & 255
        if (up && up < 30) { said.risen = up; if (!calm()) rose = { at: t, rows: up } }
        if (w.sweep && !wasSweep) { said.out = true; sweep = t }
        if (last.kind < rules.look.NONE && (w.kind >= rules.look.NONE || w.n !== last.n) && now !== key && !w.sweep) { said.laid = true; thud = t }
        if (said.pulled && !calm()) {
          // Every row above a full one comes down by as many rows as were pulled out below it.
          const from = []
          for (let r = ROWS - 1, old = ROWS - 1; r >= 0; r--, old--) { while (said.pulled.full.includes(old)) old--; from[r] = old >= 0 ? r - old : 0 }
          fell = { at: t, from }
        }
      }
      if (now !== key) { key = now; paint(w.cells) }
      wasSweep = w.sweep
      last = { cells: w.cells.slice(), kind: w.kind, turn: w.turn, x: w.x, y: w.y, rows: w.rows, got: w.got, n: w.n }
      return said
    },
    draw(ctx, w, t, { own = false, picture = 0 } = {}) {
      const practice = w.place > 0 && !w.sweep, falls = t - sweep < SWEEP_MS && w.sweep
      if (practice && !pale) pale = paintLoom({ W, H, c, color, linen: true })
      const { pic, edge } = practice && own ? pale : dark
      ctx.drawImage(pic, x - edge, y - edge)

      const beat = own && !calm() ? Math.sin(part(t, thud, 130) * Math.PI) * c * 0.05 : 0
      ctx.save()
      ctx.beginPath(); ctx.rect(x, y, W * c, H * c); ctx.clip()
      const stays = falls && calm()                    // without movement the full cloth fades instead of sliding out
      ctx.globalAlpha = practice ? (own ? 0.62 : 0.3) : stays ? 0.45 : 1
      const lift = rose.rows * (1 - out(part(t, rose.at, RISE_MS))) * c
      const slip = falls && !stays ? ease(part(t, sweep, SWEEP_MS)) : w.sweep && !stays ? 1 : 0
      const drop = fell ? part(t, fell.at + 60, PULL_MS) : 1
      if (drop >= 1) fell = null
      if (slip < 1) for (let r = TOP; r < ROWS; r++) {
        const down = fell ? fell.from[r] * (1 - drop * drop) : 0, away = slip ? Math.max(0, slip * 1.7 - (ROWS - r) / ROWS * 0.7) * (H + 2) : 0
        ctx.drawImage(layer, 0, r * c, W * c, c, x, y + (r - TOP - down + away) * c + lift + beat, W * c, c)
      }
      ctx.globalAlpha = 1
      ctx.restore()

      // Rubble on its way: one ball of wool a row, up the post. It glows once the next piece may bring it.
      let row = 0
      const all = Math.min(H, w.due.reduce((sum, d) => sum + d[0], 0)), soon = w.due.some((d) => picture >= d[1])
      if (all) {
        ctx.fillStyle = soon ? `rgb(255 214 92 / ${calm() ? 0.85 : 0.72 + Math.sin(t * 0.02) * 0.24})` : 'rgb(24 10 10 / 0.7)'
        ctx.beginPath(); ctx.roundRect(x - c * 0.47, y + (H - all) * c, c * 0.42, all * c, c * 0.2); ctx.fill()
      }
      for (const [rows, when, hole] of w.due) for (let i = 0; i < rows && row < H; i++, row++) {
        const ripe = picture >= when, size = c * 0.4, px = x - c * 0.25, py = y + (H - row - 0.5) * c, shake = ripe && own && !calm() ? Math.sin(t * 0.045 + row) * c * 0.03 : 0
        ctx.fillStyle = hole >= GROUND ? (ripe ? '#a5521f' : '#e0a765') : ripe ? '#c2402a' : '#d9d0c5'
        ctx.beginPath()
        if (hole >= GROUND) ctx.roundRect(px - size / 2 + shake, py - size * 0.3, size, size * 0.6, size * 0.12); else ctx.arc(px + shake, py, size / 2, 0, Math.PI * 2)
        ctx.fill()
        if (size > 7) { ctx.strokeStyle = 'rgb(40 16 8 / 0.5)'; ctx.lineWidth = size * 0.09; ctx.beginPath(); ctx.arc(px + shake, py + size * 0.4, size * 0.62, -2.3, -0.84); ctx.stroke(); ctx.beginPath(); ctx.arc(px + shake, py + size * 0.75, size * 0.7, -2.1, -1.04); ctx.stroke() }
      }

      // Close to the rim it gets warm there.
      const top = w.cells.findIndex(Boolean), near = top < 0 || w.sweep || practice ? 0 : Math.max(0, 1 - (Math.floor(top / W) - TOP) / 5)
      if (near > 0) {
        const f = ctx.createLinearGradient(0, y, 0, y + 6 * c), glow = near * (0.34 + (calm() ? 0 : Math.sin(t * 0.007) * 0.1))
        f.addColorStop(0, `rgb(255 92 48 / ${glow})`); f.addColorStop(1, 'rgb(255 92 48 / 0)')
        ctx.fillStyle = f; ctx.fillRect(x, y, W * c, 6 * c)
      }
      const hit = 1 - part(t, struck, 420)
      if (hit > 0) { ctx.strokeStyle = `rgb(255 214 140 / ${hit * 0.9})`; ctx.lineWidth = Math.max(1.5, c * 0.14); ctx.beginPath(); ctx.roundRect(x - c * 0.5, y - c * 0.7, W * c + c, H * c + c * 1.4, c * 0.3); ctx.stroke() }
    },
  }
}

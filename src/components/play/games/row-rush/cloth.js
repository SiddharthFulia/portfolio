// What a loom is made of, painted once for every size: woven patches in nine dyes, each
// with a pattern of its own so that nobody has to tell them apart by colour, knitted grey
// wool for the rubble, and the wood of the frame.
const TAU = Math.PI * 2
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

/** [dye, second dye, pattern of six by six threads] for every piece. */
export const DYES = [
  ['#23958d', '#a8ecd9', '000000 001100 011110 110011 100001 000000'],
  ['#8152c0', '#dcc0ff', '001100 001100 111111 111111 001100 001100'],
  ['#6f9a34', '#dcec9a', '110000 110000 001100 001100 000011 000011'],
  ['#b92f42', '#ff9f98', '000110 001100 011000 110000 100001 000011'],
  ['#dd6388', '#ffd0d8', '000000 011000 011000 000000 000011 000011'],
  ['#e6d5b0', '#a87443', '111000 111000 111000 000111 000111 000111'],
  ['#d2592f', '#ffb98c', '100100 010010 001001 100100 010010 001001'],
  ['#4461cc', '#b4c5ff', '100001 010010 001100 001100 010010 100001'],
  ['#e2982c', '#ffe0a0', '111111 000000 000000 111111 000000 000000'],
].map(([dye, second, rows]) => ({ dye, second, on: rows.split(' ').map((r) => [...r].map(Number)) }))
const WOOL = 10

const sheet = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')] }
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

// Threads over and under each other: the weft lies on top at every second place.
function weave(g, s, { dye, second, on }) {
  const t = s / 6
  g.fillStyle = dye; g.fillRect(0, 0, s, s)
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    if (on[y][x]) { g.fillStyle = second; g.fillRect(x * t, y * t, t + 0.4, t + 0.4) }
    if (s < 15) continue
    const over = (x + y) % 2
    g.fillStyle = over ? 'rgb(255 255 255 / 0.13)' : 'rgb(20 4 10 / 0.16)'
    if (over) g.fillRect(x * t, y * t + t * 0.12, t, t * 0.42); else g.fillRect(x * t + t * 0.62, y * t, t * 0.38, t)
    if (s >= 24) { g.fillStyle = 'rgb(20 4 10 / 0.2)'; g.fillRect(x * t, y * t + t * 0.86, t, Math.max(0.6, t * 0.14)) }
  }
}
// Undyed wool, knitted: three stitches side by side, three rows of them.
function wool(g, s) {
  const r = dice(97), t = s / 3
  g.fillStyle = '#6f6660'; g.fillRect(0, 0, s, s)
  g.lineCap = 'round'
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (const side of [-1, 1]) {
    const mx = (x + 0.5) * t, my = (y + 0.86) * t
    for (const [wide, tone] of s < 15 ? [[0.3, '#aaa097']] : [[0.36, '#8f867e'], [0.22, ['#b3a99f', '#bdb4aa', '#a99f96'][Math.floor(r() * 3)]]]) {
      g.strokeStyle = tone; g.lineWidth = t * wide
      g.beginPath(); g.moveTo(mx + side * t * 0.07, my); g.lineTo(mx + side * t * 0.33, my - t * 0.66); g.stroke()
    }
  }
}

/**
 * The patches of one size, in px of the canvas. patch(v, edges): v as in the cells of the
 * rules, 1 to 9 for cloth, 10 for rubble. edges: 1 above, 2 right, 4 below,
 * 8 left, where the patch ends and has a hem.
 */
export function makePatches(size) {
  const kept = new Map(), plain = new Map()
  const base = (v) => {
    if (!plain.has(v)) {
      const [c, g] = sheet(size)
      if (v === WOOL) wool(g, size); else weave(g, size, DYES[v - 1])
      plain.set(v, c)
    }
    return plain.get(v)
  }
  return (v, edges = 15) => {
    const key = v * 16 + edges
    if (kept.has(key)) return kept.get(key)
    const [c, g] = sheet(size), up = edges & 1, right = edges & 2, down = edges & 4, left = edges & 8, r = size * 0.2, hem = Math.max(1, size * 0.055)
    box(g, 0, 0, size, size, [up && left ? r : 0, up && right ? r : 0, down && right ? r : 0, down && left ? r : 0])
    g.save(); g.clip()
    g.drawImage(base(v), 0, 0)
    g.fillStyle = 'rgb(255 248 230 / 0.42)'; if (up) g.fillRect(0, 0, size, hem)
    g.fillStyle = 'rgb(255 248 230 / 0.2)'; if (left) g.fillRect(0, 0, hem, size)
    g.fillStyle = 'rgb(18 4 10 / 0.42)'; if (down) g.fillRect(0, size - hem * 1.3, size, hem * 1.3)
    g.fillStyle = 'rgb(18 4 10 / 0.26)'; if (right) g.fillRect(size - hem, 0, hem, size)
    if (size >= 20 && v < WOOL) { // the seam
      g.strokeStyle = 'rgb(255 250 236 / 0.75)'; g.lineWidth = Math.max(1, size * 0.045); g.setLineDash([size * 0.1, size * 0.1]); g.lineDashOffset = -size * 0.05
      const i = size * 0.13, line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
      if (up) line(left ? i : 0, i, right ? size - i : size, i)
      if (down) line(left ? i : 0, size - i, right ? size - i : size, size - i)
      if (left) line(i, up ? i : 0, i, down ? size - i : size)
      if (right) line(size - i, up ? i : 0, size - i, down ? size - i : size)
    }
    g.restore()
    kept.set(key, c)
    return c
  }
}

/** Where the patch of a cell ends: its neighbours are of another cloth. */
export function edgesOf(cells, i, W) {
  const v = cells[i], x = i % W
  return (cells[i - W] === v ? 0 : 1) | (x < W - 1 && cells[i + 1] === v ? 0 : 2) | (cells[i + W] === v ? 0 : 4) | (x > 0 && cells[i - 1] === v ? 0 : 8)
}

function plank(g, x, y, w, h, seed, lying) {
  const r = dice(seed), f = lying ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0)
  f.addColorStop(0, '#c98a52'); f.addColorStop(0.22, '#a9683a'); f.addColorStop(0.75, '#85492a'); f.addColorStop(1, '#5b2d1c')
  const round = Math.min(w, h) * 0.28
  box(g, x, y, w, h, round); g.fillStyle = f; g.fill()
  g.save(); g.clip()
  g.lineWidth = Math.max(0.6, Math.min(w, h) * 0.035)
  for (let i = 0; i < 7; i++) {
    const at = r(), wave = (r() - 0.5) * 0.16
    g.strokeStyle = `rgb(${r() < 0.6 ? '60 22 10' : '255 206 150'} / ${0.12 + r() * 0.14})`
    g.beginPath()
    if (lying) { g.moveTo(x, y + h * at); g.bezierCurveTo(x + w * 0.3, y + h * (at + wave), x + w * 0.7, y + h * (at - wave), x + w, y + h * at) }
    else { g.moveTo(x + w * at, y); g.bezierCurveTo(x + w * (at + wave), y + h * 0.3, x + w * (at - wave), y + h * 0.7, x + w * at, y + h) }
    g.stroke()
  }
  g.restore()
}

/**
 * An empty loom: posts, beams, and the threads between them, three to a column, the ones
 * between two columns stronger. `c` px a cell, drawn with its rim at (0, 0) of the picture
 * plus `edge`. `linen` for practice: pale cloth instead of the dark felt.
 */
export function paintLoom({ W, H, c, color, linen = false }) {
  const post = c * 0.5, beam = c * 0.72, foot = c * 0.8, edge = c, [pic, g] = sheet(W * c + 2 * edge, H * c + 2 * edge)
  g.translate(edge, edge)
  g.fillStyle = 'rgb(0 0 0 / 0.42)'; g.filter = `blur(${c * 0.3}px)`; box(g, -post, -beam + c * 0.3, W * c + 2 * post, H * c + beam + foot, c * 0.3); g.fill(); g.filter = 'none'
  const f = g.createLinearGradient(0, 0, 0, H * c)
  if (linen) { f.addColorStop(0, '#d8cdb8'); f.addColorStop(1, '#b9ac95') } else { f.addColorStop(0, '#46291f'); f.addColorStop(0.5, '#3a201b'); f.addColorStop(1, '#2e1717') }
  g.fillStyle = f; g.fillRect(0, 0, W * c, H * c)
  for (let x = 0; x <= W * 3; x++) {
    const strong = x % 3 === 0
    g.fillStyle = linen ? `rgb(110 88 66 / ${strong ? 0.42 : 0.14})` : `rgb(246 226 198 / ${strong ? 0.2 : 0.06})`
    const wide = Math.max(strong ? 1 : 0.6, c * (strong ? 0.045 : 0.025))
    g.fillRect(x * c / 3 - wide / 2, -beam, wide, H * c + beam)
  }
  if (linen) { g.fillStyle = 'rgb(110 88 66 / 0.1)'; for (let y = 0; y < H * 4; y++) g.fillRect(0, y * c / 4, W * c, Math.max(0.6, c * 0.03)) }
  const shade = g.createLinearGradient(0, 0, 0, c * 2.4)
  shade.addColorStop(0, 'rgb(0 0 0 / 0.42)'); shade.addColorStop(1, 'rgb(0 0 0 / 0)')
  g.fillStyle = shade; g.fillRect(0, 0, W * c, c * 2.4)
  plank(g, -post, -beam * 0.6, post, H * c + beam * 0.6 + foot * 0.7, 11, false)
  plank(g, W * c, -beam * 0.6, post, H * c + beam * 0.6 + foot * 0.7, 23, false)
  plank(g, -post * 1.35, -beam, W * c + post * 2.7, beam, 37, true)
  plank(g, -post * 1.35, H * c, W * c + post * 2.7, foot, 53, true)
  // Whose loom it is: the thread that is wound around both ends of the beam.
  for (const x of [-post * 0.72, W * c + post * 0.1]) for (let i = 0; i < 4; i++) {
    g.fillStyle = color; box(g, x + i * post * 0.16, -beam * 1.04, post * 0.13, beam * 1.08, post * 0.06); g.fill()
    g.fillStyle = 'rgb(255 255 255 / 0.3)'; g.fillRect(x + i * post * 0.16, -beam * 0.98, Math.max(0.5, post * 0.04), beam * 0.9)
  }
  return { pic, edge }
}

/** The small board beside the loom, on which the next pieces lie: felt in a wooden rim. */
export function paintBoard(g, x, y, w, h, c) {
  const rim = Math.max(3, c * 0.42)
  g.fillStyle = 'rgb(0 0 0 / 0.36)'; box(g, x + rim * 0.3, y + rim * 0.7, w, h, rim); g.fill()
  plank(g, x, y, w, h, 71, false)
  const f = g.createLinearGradient(0, y, 0, y + h)
  f.addColorStop(0, '#46291f'); f.addColorStop(1, '#321b18')
  box(g, x + rim, y + rim, w - 2 * rim, h - 2 * rim, rim * 0.5); g.fillStyle = f; g.fill()
  g.strokeStyle = 'rgb(12 4 4 / 0.55)'; g.lineWidth = Math.max(1, rim * 0.22); g.stroke()
}

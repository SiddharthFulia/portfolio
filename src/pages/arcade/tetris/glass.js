// The seven pieces as cast glass: one body for the whole piece, with a pressed
// mark in every cell, so that no piece is told apart by its colour alone.
// Lengths are units of the well, a cell is C of them.
//
//   drawCell(ctx, stamp, type, links, x, y, kind)    a cell of glass at x, y
//   drawShape(ctx, stamp, color, links, x, y)        its outline filled with one colour, for light on it
//   drawGhost(ctx, stamp, type, links, x, y)         where the piece will land
// `links` are the neighbours of the same piece (engine.js), `type` may be 'cold'.
export const C = 30
const EDGE = 2, R = 6.5, CUT = 4.4

// light, middle, shade
export const GLASS = {
  I: ['#c4faff', '#25c8ea', '#07597d'],
  O: ['#fff4b8', '#ffc42e', '#a8640a'],
  T: ['#ecd4ff', '#a65cf5', '#4a1a96'],
  S: ['#d2ffc6', '#46cc62', '#0d6334'],
  Z: ['#ffcdd0', '#f04058', '#850d2c'],
  L: ['#ffdcb4', '#ff8630', '#9c3d08'],
  J: ['#cbdaff', '#3f72f0', '#122a86'],
  cold: ['#b9c2cc', '#5d6772', '#272d35'],
}

// The body of a cell: round where the piece ends, straight where it goes on.
const body = (g, links, by = 0) => {
  const up = links & 1, right = links & 2, down = links & 4, left = links & 8, gap = 0.7 + by
  const x0 = left ? -0.3 : gap, y0 = up ? -0.3 : gap, x1 = right ? C + 0.3 : C - gap, y1 = down ? C + 0.3 : C - gap, r = R - by
  g.beginPath()
  g.roundRect(x0, y0, x1 - x0, y1 - y0, [up || left ? 0 : r, up || right ? 0 : r, down || right ? 0 : r, down || left ? 0 : r])
}
const poly = (g, color, ...p) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill() }

// Pressed into the glass, one for each piece.
const MARKS = {
  I: (g) => { g.moveTo(9.5, 15); g.lineTo(20.5, 15) },
  O: (g) => { g.moveTo(19, 15); g.arc(15, 15, 4, 0, 7) },
  T: (g) => { g.moveTo(15, 10.2); g.lineTo(19.8, 15); g.lineTo(15, 19.8); g.lineTo(10.2, 15); g.closePath() },
  S: (g) => { g.moveTo(11, 19); g.lineTo(19, 11) },
  Z: (g) => { g.moveTo(11, 11); g.lineTo(19, 19) },
  L: (g) => { g.moveTo(11.5, 10.5); g.lineTo(11.5, 18.5); g.lineTo(19.5, 18.5) },
  J: (g) => { g.moveTo(18.5, 10.5); g.lineTo(18.5, 18.5); g.lineTo(10.5, 18.5) },
}

const paintCell = (type, links, kind) => (g) => {
  const [light, mid, deep] = GLASS[type], up = links & 1, right = links & 2, down = links & 4, left = links & 8
  g.translate(EDGE, EDGE)
  g.save()
  body(g, links); g.clip()
  const tint = g.createLinearGradient(0, 0, C * 0.35, C)
  tint.addColorStop(0, mid); tint.addColorStop(0.55, mid); tint.addColorStop(1, deep)
  g.fillStyle = tint; g.fillRect(-1, -1, C + 2, C + 2)
  // Glass gathers the light on the side away from the lamp.
  const at = [21, 17, 24][kind], gathers = g.createRadialGradient(at, 23, 1, at, 23, 19)
  gathers.addColorStop(0, light); gathers.addColorStop(0.4, `${light}8c`); gathers.addColorStop(1, `${light}00`)
  g.globalAlpha = 0.6; g.fillStyle = gathers; g.fillRect(-1, -1, C + 2, C + 2); g.globalAlpha = 1

  // The slanting rim, only where the piece ends.
  const l = left ? 0 : CUT, t = up ? 0 : CUT, r = right ? C : C - CUT, b = down ? C : C - CUT
  if (!down) poly(g, `${deep}b8`, 0, C, l, b, r, b, C, C)
  if (!right) poly(g, `${deep}80`, C, 0, C, C, r, b, r, t)
  if (!left) poly(g, `${light}75`, 0, 0, l, t, l, b, 0, C)
  if (!up) poly(g, `${light}cc`, 0, 0, C, 0, r, t, l, t)
  if (type !== 'O') {
    if (up && left) poly(g, `${light}9c`, 0, 0, CUT, 0, CUT, CUT, 0, CUT)
    if (up && right) poly(g, `${deep}70`, C, 0, C, CUT, C - CUT, CUT, C - CUT, 0)
    if (down && left) poly(g, `${deep}80`, 0, C, CUT, C, CUT, C - CUT, 0, C - CUT)
    if (down && right) poly(g, `${deep}b0`, C, C, C - CUT, C, C - CUT, C - CUT, C, C - CUT)
  }
  if (!down) { g.fillStyle = `${light}a8`; g.fillRect(l + 1, b - 1, r - l - 2, 1) }
  if (!up) { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(left ? 0 : 5, 1.1, C - (left ? 0 : 5) - (right ? 0 : 5), 1.1) }

  // The pressed field and its mark.
  const field = g.createLinearGradient(0, 7, 0, 23)
  field.addColorStop(0, `${deep}85`); field.addColorStop(0.45, `${deep}10`); field.addColorStop(1, `${light}70`)
  g.beginPath(); g.roundRect(7.2, 7.2, 15.6, 15.6, 4.6); g.fillStyle = field; g.fill()
  g.lineWidth = 0.9; g.strokeStyle = `${deep}90`; g.stroke()
  if (MARKS[type]) {
    g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round'
    for (const [dy, color] of [[0.9, `${light}d0`], [-0.3, `${deep}cc`]]) { g.save(); g.translate(0, dy); g.beginPath(); MARKS[type](g); g.strokeStyle = color; g.stroke(); g.restore() }
  }
  // A bubble or two, and the lamp mirrored in the rim.
  g.lineWidth = 0.7; g.strokeStyle = 'rgba(255,255,255,0.65)'
  for (const [x, y, s] of [[[25, 9.5, 1.1]], [[5.6, 21.5, 1.3], [8.4, 25.4, 0.7]], [[24.6, 20, 0.9]]][kind]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke() }
  if (!up && !left) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(8.2, 4.6, 3.6, 1.15, -0.12, 0, 7); g.fill(); g.beginPath(); g.ellipse(3.7, 9, 0.9, 2.2, 0.05, 0, 7); g.fill() }
  g.restore()
  body(g, links); g.lineWidth = 0.8
  g.save(); g.clip(); g.strokeStyle = 'rgba(4,6,12,0.55)'; g.lineWidth = 1.4
  // The dark edge follows the rim, not the seams inside a piece.
  g.beginPath()
  if (!up) { g.moveTo(left ? 0 : R, 0.7); g.lineTo(right ? C : C - R, 0.7) }
  if (!down) { g.moveTo(left ? 0 : R, C - 0.7); g.lineTo(right ? C : C - R, C - 0.7) }
  if (!left) { g.moveTo(0.7, up ? 0 : R); g.lineTo(0.7, down ? C : C - R) }
  if (!right) { g.moveTo(C - 0.7, up ? 0 : R); g.lineTo(C - 0.7, down ? C : C - R) }
  g.stroke()
  g.restore()
}

const SIZE = C + EDGE * 2
export const drawCell = (ctx, stamp, type, links, x, y, kind = 0) => stamp(ctx, `${type}${links}-${kind}`, x - EDGE, y - EDGE, SIZE, SIZE, paintCell(type, links, kind))

export const drawShape = (ctx, stamp, color, links, x, y) => stamp(ctx, `${color}${links}`, x - EDGE, y - EDGE, SIZE, SIZE, (g) => { g.translate(EDGE, EDGE); g.fillStyle = color; body(g, links); g.fill() })

// Where it will land: the outline of the whole piece etched into the back wall.
export const drawGhost = (ctx, stamp, type, links, x, y) => stamp(ctx, `ghost${type}${links}`, x - EDGE, y - EDGE, SIZE, SIZE, (g) => {
  const [light, mid] = GLASS[type], up = links & 1, right = links & 2, down = links & 4, left = links & 8, e = 1.6
  g.translate(EDGE, EDGE)
  body(g, links, 0.8); g.fillStyle = `${mid}2e`; g.fill()
  g.strokeStyle = light; g.lineWidth = 2; g.lineCap = 'butt'
  const x0 = left ? 0 : e, x1 = right ? C : C - e, y0 = up ? 0 : e, y1 = down ? C : C - e, r = 5
  g.beginPath()
  if (!up) { g.moveTo(left ? x0 : x0 + r, y0); g.lineTo(right ? x1 : x1 - r, y0) }
  if (!right) { g.moveTo(x1, up ? y0 : y0 + r); g.lineTo(x1, down ? y1 : y1 - r) }
  if (!down) { g.moveTo(right ? x1 : x1 - r, y1); g.lineTo(left ? x0 : x0 + r, y1) }
  if (!left) { g.moveTo(x0, down ? y1 : y1 - r); g.lineTo(x0, up ? y0 : y0 + r) }
  if (!up && !left) { g.moveTo(x0, y0 + r); g.arcTo(x0, y0, x0 + r, y0, r) }
  if (!up && !right) { g.moveTo(x1 - r, y0); g.arcTo(x1, y0, x1, y0 + r, r) }
  if (!down && !right) { g.moveTo(x1, y1 - r); g.arcTo(x1, y1, x1 - r, y1, r) }
  if (!down && !left) { g.moveTo(x0 + r, y1); g.arcTo(x0, y1, x0, y1 - r, r) }
  g.stroke()
  if (MARKS[type]) { g.globalAlpha = 0.4; g.lineWidth = 1.8; g.lineCap = g.lineJoin = 'round'; g.beginPath(); MARKS[type](g); g.stroke() }
})

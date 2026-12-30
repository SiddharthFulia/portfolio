// The table of the room, seen from above: walnut boards with a round woven mat for the
// board to lie on. By night a lamp hangs at the upper left, by day the sun comes in
// through a window. Painted once for a size, beside the page (bake.worker.js).
// A unit is 100 pixels of the page and `px` of the picture; (0, 0) is the middle of the
// board, (x0, y0) the upper left corner of the table.
import { blend, clamp, grain, hex, lit, mix, picture, relief, shine, smooth } from '../../arcade/tabletop/paint'

const WIDE = 1.46 // of a board of the table

/** `half`: from the middle of the board to its edge. mat: [deep, mid, thin], the colours of the game. */
export function table(w, h, px, x0, y0, half, day, mat) {
  const n = grain(23), face = [0, 0, 1], c = [0, 0, 0]
  const DARK = hex('#4a2712'), WOOD = hex('#8a5028'), PALE = hex('#c98a4e'), SEAM = hex('#1a0a03')
  const [DEEP, MID, THIN] = mat.map(hex), R = half * 1.2, RING = half * 0.021
  const across = (y) => { const k = Math.floor(y / WIDE); return [k, y - k * WIDE] }
  const high = relief(w, h, (X, Y) => {
    const x = X / px + x0, y = Y / px + y0, r = Math.hypot(x, y)
    if (r < R) { // rope laid in rings: a small arch, and the turns of the yarn on it
      const ring = r / RING, u = ring - Math.floor(ring) - 0.5, twist = Math.sin(Math.atan2(y, x) * Math.round(Math.floor(ring) * 7.5 + 6) + u * 5)
      return (0.05 * Math.sqrt(1 - u * u * 3.4) + twist * 0.007 + 0.02 * smooth(R, R - 0.06, r)) * px
    }
    const [k, v] = across(y), e = Math.min(v, WIDE - v)
    return (n.fbm(x * 0.6 + k * 9, y * 16, 3) * 0.009 - 0.04 * smooth(0.05, 0, e)) * px
  })
  return picture(w, h, (X, Y, out) => {
    const x = X / px + x0, y = Y / px + y0, r = Math.hypot(x, y), a = Math.atan2(y, x)
    high.face(X, Y, face)
    let gloss = 0
    if (r < R) {
      const ring = Math.floor(r / RING), t = ring / Math.floor(R / RING) // 0 in the middle, 1 outside
      const leaf = Math.abs(Math.sin(a * 22)) > 0.3 + 0.7 * Math.abs((t - 0.9) / 0.045)
      const band = t > 0.985 ? THIN : t > 0.96 ? DEEP : t > 0.84 ? (leaf ? THIN : MID) : t > 0.815 ? DEEP : t > 0.8 ? THIN : DEEP
      const yarn = 0.86 + n.at(a * 40 + ring * 7, ring * 1.7) * 0.28
      for (let i = 0; i < 3; i++) c[i] = band[i] * yarn
    } else {
      const [k, v] = across(y), e = Math.min(v, WIDE - v), tone = n.at(k * 7.3 + 0.5, 3.6)
      const bend = n.fbm(x * 0.2 + k * 13, y * 0.5, 3) * 1.5, ring = Math.sin((y + bend * 0.5) * 19 + k * 4) * 0.5, line = n.fbm(x * 0.45 + k * 21, (y + bend * 0.4) * 13, 4) + ring * 0.24
      blend(WOOD, DARK, clamp(0.4 + tone * 0.7 + line * 0.75), c)
      blend(c, PALE, smooth(0.1, 0.62, n.fbm(x * 0.3 + k * 5, (y + bend * 0.4) * 6, 3) - tone * 0.25) * 0.34, c)
      const pore = n.at(x * 5, y * 58)
      if (pore > 0.36) blend(c, DARK, (pore - 0.36) * 1.1, c)
      blend(c, SEAM, smooth(0.03, 0.006, e) * 0.92, c)
      // Under the edge of the mat it is dark, more so away from the light.
      const under = Math.hypot(x - 0.05, y - 0.08) - R
      if (under < 0.3) for (let i = 0; i < 3; i++) c[i] *= mix(0.34, 1, smooth(-0.03, 0.3, under))
      gloss = 1
    }
    const l = 0.28 + lit(...face, 0.15) * 1.02, polish = gloss * 0.1 * shine(...face, 26)
    if (day) {
      // The window stands on the table as light: two rows of panes, a little askew.
      const u = x * 0.86 + y * 0.52, v = y * 0.9 - x * 0.34, wide = half * 0.92, tall = half * 0.8
      const bar = (q, size) => { const p = ((q % size) + size) % size; return smooth(0, 0.16, Math.min(p, size - p) - 0.09) }
      const inside = smooth(-half * 1.95, -half * 1.8, u) * smooth(half * 1.2, half, u) * smooth(-tall * 1.55, -tall * 1.4, v) * smooth(tall * 1.55, tall * 1.4, v)
      const sun = inside * bar(u + half * 1.9, wide) * bar(v, tall) * (0.92 + n.fbm(x * 0.4, y * 0.4, 2) * 0.3)
      const all = 1.18 + sun * 0.85
      for (let i = 0; i < 3; i++) out[i] = c[i] * l * all * [1.06, 1.02, 0.94][i] + polish * (0.5 + sun) + gloss * 0.012
    } else {
      const far = Math.hypot(x + half * 1.15, (y + half * 1.05) * 1.1) / half, lamp = 0.26 + 1.35 * Math.exp(-far * far * 0.3)
      for (let i = 0; i < 3; i++) out[i] = c[i] * l * lamp * [1.16, 0.94, 0.72][i] + polish * lamp * [1, 0.8, 0.5][i] + gloss * 0.03 * Math.exp(-far * far * 1.6) * [1, 0.78, 0.45][i]
    }
  })
}

// A phone held sideways shows the drawing beside the rest, so it may take the whole height, less the edge.
// What is too high for that one above the other goes into two columns, as long as every view fits into its own.
import { LAYOUTS, rowsOf } from '../scene/layouts/index.js'

export const SMALLEST = 0.82 // letters get no smaller than this
const SCALES = [1, 0.94, 0.88, SMALLEST], SHARES = [0.5, 0.58, 0.42, 0.66, 0.34], GAP = 16

/** { scale, share, left }: `left` are the places of the views in the left column, null for one above the other. */
export function beside(parts, width, height) {
  const rows = rowsOf(parts), room = height - 20, known = new Map()
  const size = (i, w, k) => {
    const key = `${i} ${w} ${k}`
    if (!known.has(key)) {
      const { view, states } = parts[i], plan = LAYOUTS[view.type].plan(states, w / k, view, view.type === 'row' ? rows : undefined)
      known.set(key, { high: plan.h * k + Math.ceil((view.label.length * 7.3) / w) * 19 + 10, fits: plan.w * k <= w + 1 })
    }
    return known.get(key)
  }
  const all = parts.map((_, i) => i), high = (list, w, k) => list.reduce((sum, i) => sum + size(i, w, k).high, 0)
  const one = SCALES.find((k) => high(all, width, k) <= room)
  if (one || parts.length < 2) return { scale: one ?? SMALLEST, left: null }
  // The first view stays on the left. Neighbours stay together, if that is possible.
  const splits = all.slice(1).map((n) => all.slice(0, n))
  if (parts.length === 3) splits.push([0, 2])
  for (const scale of SCALES) for (const share of SHARES) for (const left of splits) {
    const w = (width - GAP) * share, right = all.filter((i) => !left.includes(i))
    const ok = (list, wide) => list.every((i) => size(i, wide, scale).fits) && high(list, wide, scale) <= room
    if (ok(left, w) && ok(right, width - GAP - w)) return { scale, share, left }
  }
  return { scale: SMALLEST, left: null }
}

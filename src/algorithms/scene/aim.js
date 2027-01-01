// Where a drawing that is wider than the screen is pushed to, so that one sees what the step is about.

/** All places as [left, right] in px of the drawing: `at` those in focus, `moved` those of them that came or went on with
    this step, `fresh` those with a new value, `marked` what has a colour. `left` is how far the drawing is pushed now,
    `width` what is seen of it. → how far to push it, or null if it is right as it is. */
export function aim({ at, moved = [], fresh = [], marked = [], left, width, scale = 1 }) {
  const from = (xs) => Math.min(...xs.map((x) => x[0])) * scale, to = (xs) => Math.max(...xs.map((x) => x[1])) * scale
  const fits = (xs) => to(xs) - from(xs) <= width, seen = (x) => x[0] * scale >= left && x[1] * scale <= left + width
  const first = (xs) => [xs.reduce((a, b) => (b[0] < a[0] ? b : a))]
  let about
  if (at.length) {
    // Everything, if it fits. Otherwise what has just changed, and never the middle between two places that are both out of sight.
    const ways = [[...at, ...fresh], fresh, moved].filter((xs) => xs.length)
    about = ways.find(fits)
    if (!about) { const some = ways.at(-1); if (some.some(seen)) return null; about = first(some) }
  } else if (marked.length) {
    about = marked
    if (!fits(marked)) { if (marked.some(seen)) return null; about = first(marked) }
  } else return null
  const a = from(about), b = Math.min(to(about), a + width) // of a place that is wider than the screen the beginning
  return a < left + 16 || b > left + width ? Math.max(0, (a + b) / 2 - width / 2) : null
}

// n cards in rows of at most m, every row filled to both edges: as few rows as it takes,
// and the first ones hold one card more. Gives how many of 12 columns each card spans.
export function spansOf(n, m) {
  const rows = Math.ceil(n / m), few = Math.floor(n / rows), more = (n % rows) * (few + 1)
  return Array.from({ length: n }, (_, i) => 12 / (i < more ? few + 1 : few))
}

/** The style of card i of n in .mlm-rows, whose width chooses among two, three and four in a row. */
export const cell = (n, i) => ({ '--of2': spansOf(n, 2)[i], '--of3': spansOf(n, 3)[i], '--of4': spansOf(n, 4)[i] })

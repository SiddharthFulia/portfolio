// The cells a finger or mouse passed on its way from one grid cell to the next,
// without the first one. A quick stroke skips cells between two pointer events.
// Neighbouring cells always share a side, so a drawn road or wall has no gap.
export const strokeCells = (from, to) => {
  const cells = [], dx = Math.abs(to.x - from.x), dy = Math.abs(to.y - from.y)
  const sx = Math.sign(to.x - from.x), sy = Math.sign(to.y - from.y)
  let { x, y } = from
  for (let i = 0, j = 0; i < dx || j < dy;) {
    if (j >= dy || (i < dx && (i + 0.5) * dy <= (j + 0.5) * dx)) { x += sx; i++ } else { y += sy; j++ }
    cells.push({ x, y })
  }
  return cells
}

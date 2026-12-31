// S start, G goal, # wall. The rows are read as one long line of cells, so a cell
// is a single number: one more is a step right, one row width more a step down.
const MAP = [
  'S..#....',
  '.#.#.##.',
  '.#......',
  '.####.#.',
  '......#G',
]

function neighbours(cells, width, cell) {
  const next = []
  if ((cell + 1) % width) next.push(cell + 1)
  if (cell + width < cells.length) next.push(cell + width)
  if (cell % width) next.push(cell - 1)
  if (cell >= width) next.push(cell - width)
  return next.filter((n) => cells[n] !== '#')
}

/** Goes back from the goal to the start and turns that around. */
function trace(from, goal) {
  const path = []
  for (let cell = goal; cell !== null; cell = from.get(cell)) path.unshift(cell)
  return path
}

function draw(map, path) {
  const cells = [...map.join('')]
  for (const cell of path.slice(1, -1)) cells[cell] = '*'
  return map.map((row, r) => cells.slice(r * row.length, (r + 1) * row.length).join('')).join('\n')
}

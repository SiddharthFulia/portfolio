// S start, G goal, # wall. The rows are read as one long line of cells, so a cell
// is a single number: one more is a step right, one row width more a step down.
const MAP = [
  'S..#....',
  '.#.#.##.',
  '.#......',
  '.####.#.',
  '......#G',
]

function neighbours(cells: string, width: number, cell: number): number[] {
  const next: number[] = []
  if ((cell + 1) % width) next.push(cell + 1)
  if (cell + width < cells.length) next.push(cell + width)
  if (cell % width) next.push(cell - 1)
  if (cell >= width) next.push(cell - width)
  return next.filter((n) => cells[n] !== '#')
}

/** Goes back from the goal to the start and turns that around. */
function trace(from: Map<number, number | null>, goal: number): number[] {
  const path: number[] = []
  for (let cell: number | null = goal; cell !== null; cell = from.get(cell)!) path.unshift(cell)
  return path
}

function draw(map: string[], path: number[]): string {
  const cells = [...map.join('')]
  for (const cell of path.slice(1, -1)) cells[cell] = '*'
  return map.map((row, r) => cells.slice(r * row.length, (r + 1) * row.length).join('')).join('\n')
}

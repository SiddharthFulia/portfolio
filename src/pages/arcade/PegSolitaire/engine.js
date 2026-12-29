// English peg solitaire: 33 holes in a cross. A peg jumps straight over a
// neighbour into an empty hole and the jumped peg leaves. The puzzle is solved
// by one last peg in the centre. A puzzle is { pegs: [hole...] }, the pegs it
// starts with, and the player's marks are the jumps made so far, [from, to].
export const HOLES = []
export const AT = {} // 'row,col' -> hole
for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if ((r > 1 && r < 5) || (c > 1 && c < 5)) { AT[`${r},${c}`] = HOLES.length; HOLES.push([r, c]) }
export const CENTRE = AT['3,3']

// Every jump the board allows, as [from, over, to], and the ones from each hole.
export const JUMPS = HOLES.flatMap(([r, c], from) => [[-1, 0], [1, 0], [0, -1], [0, 1]].flatMap(([dr, dc]) => {
  const over = AT[`${r + dr},${c + dc}`], to = AT[`${r + 2 * dr},${c + 2 * dc}`]
  return over == null || to == null ? [] : [[from, over, to]]
}))
const FROM = HOLES.map((_, h) => JUMPS.filter((j) => j[0] === h))
export const between = (from, to) => FROM[from].find((j) => j[2] === to)?.[1]

// Which holes are filled after some jumps. Throws on a jump that isn't legal,
// so a damaged save is dropped rather than shown.
export function board(puzzle, jumps) {
  const on = Array(33).fill(false)
  for (const h of puzzle.pegs) on[h] = true
  for (const [from, to] of jumps) {
    const over = between(from, to)
    if (over == null || !on[from] || !on[over] || on[to]) throw new Error('not a legal jump')
    on[from] = on[over] = false
    on[to] = true
  }
  return on
}

export const landings = (on, from) => (on[from] ? FROM[from].filter(([, over, to]) => on[over] && !on[to]).map((j) => j[2]) : [])
export const stuck = (on) => !JUMPS.some(([from, over, to]) => on[from] && on[over] && !on[to])
export const count = (on) => on.reduce((n, x) => n + (x ? 1 : 0), 0)

export const start = () => []
export function solved(puzzle, jumps) {
  const on = board(puzzle, jumps)
  return jumps.length === puzzle.pegs.length - 1 && on[CENTRE]
}

// Where every peg is now, in the order of puzzle.pegs, for the drawing: pegs
// keep their colour and slide from hole to hole. Taken pegs stay where they fell.
export function trace(puzzle, jumps) {
  const now = puzzle.pegs.map((home) => ({ home, at: home, gone: false, hops: 0 }))
  for (const [from, to] of jumps) {
    const over = between(from, to)
    for (const p of now) {
      if (p.gone) continue
      if (p.at === from) { p.at = to; p.hops++ } else if (p.at === over) p.gone = true
    }
  }
  return now
}

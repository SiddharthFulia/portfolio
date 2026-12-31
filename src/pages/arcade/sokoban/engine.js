// The rules of Sokoban, without a picture: scripts/test-sokoban.mjs plays them.
//
//   parse(text)        a level: { grid, cols, rows, boxes: [[x, y]], player: [x, y] }
//   move(level, way)   null when something is in the way, else the level after the
//                      step: { level, box, home } with the crate that was pushed (or
//                      -1) and whether it now stands on a place
export const WAYS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] }

export function parse(text) {
  const lines = text.split('\n'), rows = lines.length, cols = Math.max(...lines.map((l) => l.length)), boxes = []
  let player = null
  const grid = Array.from({ length: rows }, (_, y) => Array.from({ length: cols }, (_, x) => {
    const ch = lines[y][x] || ' '
    if (ch === '$' || ch === '*') boxes.push([x, y])
    if (ch === '@' || ch === '+') player = [x, y]
    return ch === '#' ? '#' : ch === '.' || ch === '*' || ch === '+' ? '.' : ' '
  }))
  return { grid, boxes, player, cols, rows }
}

// What lies outside the drawing counts as wall: a level of one's own may be open at the side.
export const isWall = ({ grid }, x, y) => (grid[y]?.[x] ?? '#') === '#'
export const isPlace = ({ grid }, x, y) => grid[y]?.[x] === '.'
export const boxAt = ({ boxes }, x, y) => boxes.findIndex(([bx, by]) => bx === x && by === y)
export const solved = (level) => level.boxes.every(([x, y]) => isPlace(level, x, y))

export function move(level, way) {
  const [dx, dy] = WAYS[way], x = level.player[0] + dx, y = level.player[1] + dy
  if (isWall(level, x, y)) return null
  const box = boxAt(level, x, y)
  if (box < 0) return { level: { ...level, player: [x, y] }, box, home: false }
  const to = [x + dx, y + dy]
  if (isWall(level, ...to) || boxAt(level, ...to) >= 0) return null
  return { level: { ...level, player: [x, y], boxes: level.boxes.map((b, i) => (i === box ? to : b)) }, box, home: isPlace(level, ...to) }
}

// The same room lying on its side, for a stage of the other shape. What is a step
// down here is a step to the right there.
export const TURN = { up: 'left', left: 'up', down: 'right', right: 'down' }
export const turned = ({ grid, boxes, player, cols, rows }) => ({
  grid: Array.from({ length: cols }, (_, y) => Array.from({ length: rows }, (_, x) => grid[x][y])),
  boxes: boxes.map(([x, y]) => [y, x]), player: player && [player[1], player[0]], cols: rows, rows: cols,
})

// The steps to a free spot without touching a crate, or null.
export function walkTo(level, [tx, ty]) {
  const [px, py] = level.player, key = (x, y) => y * level.cols + x, from = new Map([[key(px, py), null]]), queue = [[px, py]]
  for (const [x, y] of queue) {
    if (x === tx && y === ty) { const steps = []; for (let at = from.get(key(x, y)); at; at = from.get(at.key)) steps.unshift(at.way); return steps }
    for (const way in WAYS) { const nx = x + WAYS[way][0], ny = y + WAYS[way][1]; if (from.has(key(nx, ny)) || isWall(level, nx, ny) || boxAt(level, nx, ny) >= 0) continue; from.set(key(nx, ny), { key: key(x, y), way }); queue.push([nx, ny]) }
  }
  return null
}

// Three stars within 75% of par, two within 110%, one for a solution. After
// more hints than three stars allow, two at most.
export const starsFor = (moves, par, helped = false) => (moves <= par * 0.75 && !helped ? 3 : moves <= par * 1.1 ? 2 : 1)

// What is wrong with a level somebody wrote, or null.
export function fault(level) {
  const many = level.boxes.length, places = level.grid.flat().filter((c) => c === '.').length
  if (!level.player) return 'The level needs a worker (@).'
  if (!many) return 'The level needs at least one crate ($).'
  if (places !== many) return `There must be as many places as crates: ${places} ${places === 1 ? 'place' : 'places'}, ${many} ${many === 1 ? 'crate' : 'crates'}.`
  return null
}

export const encode = (text) => { try { return btoa(unescape(encodeURIComponent(text))) } catch { return '' } }
export const decode = (code) => { try { return decodeURIComponent(escape(atob(code))) } catch { return null } }

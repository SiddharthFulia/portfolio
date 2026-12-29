// Minesweeper's board logic: laying mines, opening cells, boards without
// guessing. Run with: node src/pages/__tests__/codex.minesweeper.mjs

import assert from 'node:assert/strict'
import { makeBoard, neighboursOf, openCells, placeMines, solvable } from '../arcade/minesweeper/board.js'
import { EDGE, fitCell, GAP, keepUnder } from '../arcade/minesweeper/view.js'

const SIZES = [
  { w: 9, h: 9, mines: 10 },
  { w: 16, h: 16, mines: 40 },
  { w: 30, h: 16, mines: 99 },
]
const none = (n) => new Uint8Array(n)

for (const size of SIZES) {
  const { w, h, mines } = size
  const near = neighboursOf(w, h)
  for (let run = 0; run < 50; run++) {
    const first = Math.floor(Math.random() * w * h)
    const board = placeMines(size, first)
    assert.equal(board.filter((v) => v === -1).length, mines, 'number of mines')
    assert.equal(board[first], 0, 'the first click opens an empty cell')
    board.forEach((v, i) => { if (v !== -1) assert.equal(v, near[i].filter((j) => board[j] === -1).length, 'numbers count the mines around') })

    const open = openCells(size, board, none(w * h), none(w * h), [first])
    assert.ok(open[first] && open.every((o, i) => !o || board[i] !== -1), 'opening never touches a mine')
    open.forEach((o, i) => { if (o && board[i] === 0) assert.ok(near[i].every((j) => open[j]), 'everything around a 0 is open') })
  }
  console.log(`PASS ${w}x${h}: mines, numbers, opening`)
}

// The page used to hang here: the list of open cells still had the old, shorter
// size when the board had already changed, and the same cells came back forever.
{
  const [small, , big] = SIZES
  const board = placeMines(big, 200)
  const open = openCells(big, board, none(small.w * small.h), none(small.w * small.h), [200])
  assert.equal(open.length, big.w * big.h)
  console.log('PASS a list of the wrong size ends as well')
}

// Flags stay closed, and a board with almost no room still gets its mines.
{
  const size = { w: 5, h: 5, mines: 0 }
  const flags = none(25); flags[24] = 1
  const open = openCells(size, placeMines(size, 0), none(25), flags, [0])
  assert.equal(open[24], 0)
  assert.equal(open.filter(Boolean).length, 24)
  const dense = placeMines({ w: 5, h: 5, mines: 24 }, 12)
  assert.equal(dense.filter((v) => v === -1).length, 24)
  assert.notEqual(dense[12], -1)
  console.log('PASS flags and dense boards')
}

// `logical` tells the truth, and the search stops when its time is up.
{
  const size = SIZES[1]
  const { board, logical } = makeBoard(size, 100, { budget: 5000 })
  assert.equal(logical, true)
  assert.equal(solvable(size, board, 100), true)
  let calls = 0
  const hopeless = { w: 9, h: 9, mines: 60 }
  const late = makeBoard(hopeless, 40, { budget: 20, now: () => calls++ })
  assert.equal(late.board.filter((v) => v === -1).length, 60)
  assert.ok(calls <= 22, 'gives up in time')
  console.log('PASS boards without guessing')
}

// A phone gets cells of 32 px and more, with half a cell showing at the side
// when the board goes on; a mouse gets the whole board.
{
  for (const room of [296, 336, 366, 402, 744]) for (const { w, h } of SIZES) {
    const { cell, pan } = fitCell({ w, h, room, tall: 500, touch: true })
    assert.ok(cell >= 32, `${w} columns in ${room} px: ${cell}`)
    if (!pan) assert.ok((cell + GAP) * w <= room - EDGE, 'fits')
    else {
      const shown = (room - EDGE) / (cell + GAP)
      assert.ok(shown < w, 'there is more to see')
      assert.ok(shown % 1 > 0.2 && shown % 1 < 0.9, `${w} columns in ${room} px end on an edge: ${shown}`)
    }
  }
  assert.deepEqual(fitCell({ w: 30, h: 16, room: 900, tall: 570, touch: false }), { cell: 28, pan: false })
  // Zooming keeps the spot under the fingers.
  const spot = (scroll, at, cell) => (scroll + at - 6) / (cell + GAP)
  assert.ok(Math.abs(spot(keepUnder(300, 120, 34, 51), 120, 51) - spot(300, 120, 34)) < 1e-9)
  console.log('PASS cells for fingers')
}

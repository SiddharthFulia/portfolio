// A tic-tac-toe player that never loses. Before each move it plays every possible rest
// of the game to its end and takes the move that is best even against a perfect
// opponent (minimax). Lines that can't change the result are skipped (alpha-beta).
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

// A board is a list of nine squares, row by row: 'X', 'O' or '.' for a free one.
type Player = 'X' | 'O'
type Board = string[]
const other = (player: Player): Player => (player === 'X' ? 'O' : 'X')
const free = (board: Board): number[] => board.flatMap((square, i) => (square === '.' ? [i] : []))
const won = (board: Board, player: Player): boolean => LINES.some((line) => line.every((i) => board[i] === player))

/** What the board is worth for the player whose turn it is: above 0 they win, 0 is a draw. */
function worth(board: Board, player: Player, atLeast = -10, atMost = 10): number {
  const left = free(board)
  // Losing early is worse than losing late, so it holds out as long as it can.
  if (won(board, other(player))) return -1 - left.length
  let best = left.length ? -10 : 0
  for (const i of left) {
    board[i] = player
    // What is good for the other one is bad for me: one function serves both sides.
    best = Math.max(best, -worth(board, other(player), -atMost, -Math.max(atLeast, best)))
    board[i] = '.'
    if (best >= atMost) break // the other one would never let it come to this
  }
  return best
}

export function bestMove(board: Board, player: Player): number {
  const rated = free(board).map((i) => {
    const next = [...board]
    next[i] = player
    return { i, worth: -worth(next, other(player)) }
  })
  return rated.reduce((a, b) => (b.worth > a.worth ? b : a)).i
}

// X stands at 0 and 4 and would win at 8, so it has to block there.
console.log('O takes', bestMove([...'X...X..O.'], 'O'))

// Two perfect players: always a draw.
const board = [...'.........']
let turn: Player = 'X'
while (free(board).length && !won(board, other(turn))) {
  board[bestMove(board, turn)] = turn
  turn = other(turn)
}
console.log(board.join(''), won(board, 'X') || won(board, 'O') ? 'somebody won' : 'draw')

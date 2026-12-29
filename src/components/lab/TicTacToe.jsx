import { useEffect, useRef, useState } from 'react'
import { Button } from '../ui'
import { Act, Deck, Facts, Label, Say } from './kit'

const WINS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]

const winner = board => {
  for (const [a, b, c] of WINS)
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  return board.every(Boolean) ? 'draw' : null
}

const minimax = (board, isMax, depth, alpha, beta) => {
  const w = winner(board)
  if (w === 'O') return 10 - depth
  if (w === 'X') return depth - 10
  if (w === 'draw') return 0

  if (isMax) {
    let best = -Infinity
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue
      board[i] = 'O'
      best = Math.max(best, minimax(board, false, depth + 1, alpha, beta))
      board[i] = null
      alpha = Math.max(alpha, best)
      if (beta <= alpha) break
    }
    return best
  } else {
    let best = Infinity
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue
      board[i] = 'X'
      best = Math.min(best, minimax(board, true, depth + 1, alpha, beta))
      board[i] = null
      beta = Math.min(beta, best)
      if (beta <= alpha) break
    }
    return best
  }
}

const bestMove = board => {
  let best = -Infinity, move = -1
  for (let i = 0; i < 9; i++) {
    if (board[i]) continue
    board[i] = 'O'
    const score = minimax(board, false, 0, -Infinity, Infinity)
    board[i] = null
    if (score > best) { best = score; move = i }
  }
  return move
}

const TicTacToe = () => {
  const [board, setBoard] = useState(Array(9).fill(null))
  const [scores, setScores] = useState({ X: 0, O: 0, draw: 0 })
  const [thinking, setThinking] = useState(false)
  const [lastAI, setLastAI] = useState(null)
  const [log, setLog] = useState([])
  const gone = useRef(false)
  useEffect(() => { gone.current = false; return () => { gone.current = true } }, [])

  const w = winner(board)
  const winLine = WINS.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c])

  const click = async i => {
    if (board[i] || w || thinking) return
    const nb = [...board]; nb[i] = 'X'
    setBoard(nb); setLog(l => [...l, `You took square ${i + 1}`])

    const w1 = winner(nb)
    if (w1) { setScores(s => ({ ...s, [w1]: (s[w1] || 0) + 1 })); return }

    setThinking(true)
    await new Promise(r => setTimeout(r, 500))
    if (gone.current) return
    const move = bestMove([...nb])
    if (move !== -1) {
      nb[move] = 'O'; setLastAI(move)
      setBoard([...nb])
      setLog(l => [...l, `The computer took square ${move + 1}`])
      const w2 = winner(nb)
      if (w2) setScores(s => ({ ...s, [w2]: (s[w2] || 0) + 1 }))
    }
    setThinking(false)
  }

  const reset = () => { setBoard(Array(9).fill(null)); setLastAI(null); setLog([]) }

  const say = thinking ? 'The computer is thinking'
    : w === 'draw' ? 'A draw. That is as good as it gets.'
    : w === 'X' ? 'You won. That should not be possible.'
    : w === 'O' ? 'The computer wins' : 'Your turn'

  return (
    <Deck
      side={
        <>
          <Facts items={[['You', scores.X], ['Draws', scores.draw || 0], ['Computer', scores.O || 0]]} />
          <Act variant='primary' onClick={reset} disabled={thinking || !board.some(Boolean)}>{w ? 'Play again' : 'Start over'}</Act>
          <div>
            <Label>Why it never loses</Label>
            <p className='text-[15px] leading-relaxed text-ink-2'>
              Before each move the computer plays every possible rest of the game to its end and counts 10 for a win, 0 for a
              draw and minus 10 for a loss, a little less the longer it takes. It expects you to play just as well, and picks
              the move with the best result. Lines that cannot beat the best one so far are skipped, which is known as
              alpha-beta pruning.
            </p>
          </div>
          <div>
            <Label>Moves</Label>
            <ol className='min-h-[56px] space-y-1 text-[15px] text-ink-2'>
              {log.length ? log.map((l, i) => <li key={i}>{l}</li>) : <li>No move yet</li>}
            </ol>
          </div>
        </>
      }
    >
      <div className='grid h-full place-items-center rounded-2xl bg-bg px-4 py-6 sm:py-8'>
        <div className='w-full max-w-[440px]'>
          <Say className='mb-5 text-center !text-2xl' tone={w === 'O' ? 'bad' : w === 'X' ? 'good' : thinking ? 'busy' : 'plain'}>{say}</Say>
          <div className='lab-board grid grid-cols-3 gap-2 sm:gap-3'>
            {board.map((cell, i) => (
              <Button key={i} variant='bare' onClick={() => click(i)} aria-label={`Square ${i + 1}, ${cell ? (cell === 'X' ? 'yours' : 'the computer') : 'empty'}`}
                className={`!grid aspect-square w-full !place-items-center rounded-2xl transition-[background-color,transform,filter] duration-200 ${winLine?.includes(i) ? 'bg-accent-rose/30' : i === lastAI ? 'bg-surface-2 ring-2 ring-line-strong' : 'bg-surface-2'} ${!cell && !w && !thinking ? 'hover:brightness-125 active:scale-95' : '!cursor-default'}`}>
                {cell && (
                  <svg viewBox='0 0 40 40' className='mo-pop h-1/2 w-1/2' fill='none' stroke={cell === 'X' ? 'rgb(var(--accent-c))' : '#22d3ee'} strokeWidth='5' strokeLinecap='round' aria-hidden>
                    {cell === 'X' ? <path d='M7 7l26 26M33 7L7 33' /> : <circle cx='20' cy='20' r='14' />}
                  </svg>
                )}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Deck>
  )
}

export default TicTacToe

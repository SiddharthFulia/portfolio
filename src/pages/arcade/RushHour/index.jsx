// /codex/rush-hour: slide the others aside and drive the red car out.
import { useEffect, useMemo, useState } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import PuzzleBar from '../../../components/arcade/puzzle/PuzzleBar'
import PuzzleStage from '../../../components/arcade/puzzle/PuzzleStage'
import useCursor from '../../../components/arcade/puzzle/useCursor'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import useReplay from '../../../components/arcade/puzzle/useReplay'
import Lot, { SHAPE } from './Lot'
import { deal, nameOf } from './deal'
import { EXIT, N, helps, park, room, solve, solved, start } from './engine'
import './rush.css'

const RULES = [
  { heading: 'Goal', body: 'Get the red car out through the gap on the right.' },
  { heading: 'Moving', body: 'Every car and truck only slides along its own line: forwards and backwards, never sideways and never through another one. One slide counts as one move, however far it goes.' },
  { heading: 'How to slide', body: 'Drag a vehicle and let go. Or tap it, then tap one of the dotted squares it can reach.' },
  { heading: 'A way to think', body: 'Follow the headlights: they stop at whatever is in the way. Ask what that one needs in order to leave, then what is in its way, and work back until you find something that can move.' },
  { heading: 'Keyboard', body: 'Arrow keys choose a square. Enter picks up the vehicle on it, the arrows slide it and Enter puts it down. Escape puts it back.\nZ undoes, Y redoes, H makes the next best move, N deals a new car park.' },
  { heading: 'Difficulty', body: 'Easy takes 6 to 12 moves, Medium 13 to 22 and Hard 23 or more. The fewest possible is shown next to the buttons. No vehicle is there for show: take any one away and the way out gets shorter.' },
]
const ARROWS = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [1, -1], arrowright: [1, 1] } // [across, way]
const put = (spots, i, to) => spots.map((p, j) => (j === i ? to : p))

export default function RushHour() {
  const game = usePuzzle({ slug: 'rush-hour', deal, start, solved, rank: 'moves' })
  const { puzzle, marks, won, sfx, play } = game
  const { cars, fewest } = puzzle
  const cursor = useCursor(N, N)
  const replay = useReplay(game, 520)
  const [choice, setPicked] = useState(null)
  const [held, setHeld] = useState(null) // where the arrow keys have it, until Enter
  const [nudge, setNudge] = useState(null)
  const picked = choice < cars.length ? choice : null // a new board may have fewer cars

  useEffect(() => { setPicked(null); setHeld(null); setNudge(null) }, [marks, puzzle])
  const spots = useMemo(() => (held == null || picked == null ? marks : put(marks, picked, held)), [marks, picked, held])
  const under = cursor.on ? park(cars, spots)[cursor.r * N + cursor.c] : -1

  const pick = (i) => { setHeld(null); setPicked(i); replay.stop() }
  const slide = (i, to) => {
    replay.stop()
    if (!i && to === EXIT) sfx.noise({ dur: 0.7, gain: 0.03, filterFreq: 420 })
    else sfx.beep({ freq: 190, type: 'triangle', dur: 0.07, gain: 0.06, sweep: -70 })
    play(put(marks, i, to))
    setPicked(null)
    setHeld(null)
  }

  const onHint = () => {
    replay.stop()
    const path = solve(cars, marks), { car, to } = path[0], d = to - marks[car], left = path.length - 1
    const way = cars[car][0] ? (d > 0 ? 'right' : 'left') : d > 0 ? 'down' : 'up'
    const next = helps(cars, marks, path)
    const to2 = put(marks, car, to)
    game.hint(to2, left ? `Moved the ${nameOf(puzzle, car)} ${way} ${Math.abs(d)}${next == null ? '' : ` to make room for the ${nameOf(puzzle, next)}`}. ${left} ${left === 1 ? 'move' : 'moves'} to go.` : '')
    setTimeout(() => setNudge(car))
  }
  const onSolution = () => {
    let now = marks
    replay.play(solve(cars, marks).map(({ car, to }) => (now = put(now, car, to))))
  }

  usePuzzleKeys(game, {
    onHint,
    more: (key, e) => {
      if (key === 'tab') cursor.point(cursor.r, cursor.c) // Enter belongs to the buttons again
      if (won) return
      if (key === 'escape') { pick(null); return }
      if (key === 'enter' && cursor.on) {
        e.preventDefault()
        if (picked == null) { if (under >= 0) pick(under) }
        else if (held != null && held !== marks[picked]) slide(picked, held)
        else pick(null)
      } else if (picked != null && cursor.on && ARROWS[key]) {
        e.preventDefault()
        const [across, way] = ARROWS[key], [low, high] = room(cars, marks, picked), to = spots[picked] + way
        if (across !== cars[picked][0] || to < low || to > high) return
        if (!picked && to === EXIT) slide(0, to)
        else setHeld(to)
        cursor.key(key, e)
      } else cursor.key(key, e)
    },
  })

  const status = picked != null && cursor.on ? 'Slide it with the arrow keys, then press Enter.'
    : picked != null ? 'Tap a dotted square to slide there, or drag.'
      : `The fewest possible is ${fewest} moves.`
  const carPark = (
    <Lot
      key={cars.join()} // new cars start in their places instead of sliding there from the old ones
      puzzle={puzzle} spots={spots} won={won} picked={picked} cursor={under >= 0 ? under : null} nudge={nudge}
      onPick={(i) => { cursor.point(cursor.r, cursor.c); pick(i) }} onSlide={slide}
    />
  )
  return (
    <GameShell title="Rush Hour" goal="Get the red car out through the gap on the right." rules={RULES} controls={[{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Pick' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]} {...game.shell}>
      <PuzzleStage board={carPark} shape={SHAPE}>
        <PuzzleBar game={game} status={status} note={game.moves <= fewest ? 'That is the fewest possible.' : `It can be done in ${fewest}.`} onHint={onHint} onSolution={onSolution} />
      </PuzzleStage>
    </GameShell>
  )
}

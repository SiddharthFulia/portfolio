// /codex/peg-solitaire: jump pegs until one is left, in the centre.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '../../../components/ui'
import GameShell from '../../../components/arcade/GameShell'
import PuzzleBar from '../../../components/arcade/puzzle/PuzzleBar'
import PuzzleStage from '../../../components/arcade/puzzle/PuzzleStage'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import useReplay from '../../../components/arcade/puzzle/useReplay'
import Board from './Board'
import { deal } from './deal'
import { AT, CENTRE, HOLES, board, count, landings, solved, start, stuck, trace } from './engine'
import useSolver from './useSolver'
import './pegs.css'

const RULES = [
  { heading: 'Goal', body: 'Clear the board until one peg is left, in the ringed hole in the centre.' },
  { heading: 'Jumping', body: 'A peg jumps over the peg next to it into the empty hole just beyond, straight up, down, left or right. The peg it jumped over leaves the board.' },
  { heading: 'How to jump', body: 'Tap a peg and the holes it can reach light up, then tap one of them. Or drag the peg there.' },
  { heading: 'When it goes wrong', body: 'Pegs left out on the edges are the usual trouble, so bring them in early. Check tells you whether the board can still be solved, and if not, how far to go back.' },
  { heading: 'Keyboard', body: 'Arrow keys move around the board. Enter picks up a peg, then an arrow jumps that way. Enter again lets go.\nZ undoes, Y redoes, H makes a jump for you, N deals a new board.' },
  { heading: 'Difficulty', body: 'Easy has small shapes of 5 to 10 pegs and Medium 12 to 21. Hard starts with the full board of 32 pegs and only the centre empty, then goes on to other large shapes. Every one can be solved.' },
]
const ARROWS = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }
const jumpsOf = (n) => `${n} ${n === 1 ? 'jump' : 'jumps'}`

export default function PegSolitaire() {
  const game = usePuzzle({ slug: 'peg-solitaire', deal, start, solved })
  const { puzzle, marks, won, play, say, sfx } = game
  const on = useMemo(() => board(puzzle, marks), [puzzle, marks])
  const pegs = useMemo(() => trace(puzzle, marks), [puzzle, marks])
  const left = count(on), dead = !won && stuck(on)
  const solver = useSolver(puzzle, marks)
  const replay = useReplay(game, 480)
  const [picked, setPicked] = useState(null)
  const [cursor, setCursor] = useState({ h: CENTRE, on: false })
  const [lit, setLit] = useState(null) // { marks, h }: where a hint has just landed
  const [lost, setLost] = useState(null) // { marks, back }: what the solver said about this position

  useEffect(() => { setPicked(null) }, [puzzle])
  const hold = picked != null && on[picked] ? picked : null // undo can take the picked peg away

  const jump = useCallback((from, to) => {
    const next = [...marks, [from, to]]
    sfx.beep({ freq: 560, type: 'triangle', dur: 0.08, gain: 0.06, sweep: -240 })
    play(next)
    setPicked(landings(board(puzzle, next), to).length ? to : null)
  }, [marks, play, puzzle, sfx])
  const pick = useCallback((h) => { replay.stop(); setPicked(h) }, [replay.stop]) // eslint-disable-line react-hooks/exhaustive-deps
  const press = useCallback((h) => {
    if (won) return
    replay.stop()
    if (hold != null && landings(on, hold).includes(h)) { jump(hold, h); return }
    if (!on[h] || h === hold) { setPicked(null); return }
    if (!landings(on, h).length) { setPicked(null); say(dead ? '' : 'That peg has nothing to jump right now.'); return }
    say('')
    setPicked(h)
  }, [won, on, hold, dead, jump, say, replay.stop]) // eslint-disable-line react-hooks/exhaustive-deps

  const goBack = (n) => {
    for (let i = 0; i < n; i++) game.undo()
    setPicked(null)
    say(`Back at ${left + n} pegs. From here it can be solved.`)
  }
  const tell = ({ back, sure }) => {
    setLost({ marks, back })
    return `${sure ? 'This can no longer be solved.' : 'I could not find a way to finish from here.'} Go back ${jumpsOf(back)} and it can.`
  }
  const onHint = () => {
    replay.stop()
    setPicked(null)
    solver.look((r) => {
      if (!r.path) { game.hint((m) => m, tell(r)); return }
      const to = r.path.length - 1
      const why = r.ways === 1 ? `Of the ${r.all} jumps here, only this one still leads to the centre.`
        : r.ways ? `${r.ways} of the ${r.all} jumps here can still win, and this is one of them.` : 'This jump keeps the way to the centre open.'
      const next = [...marks, r.path[0]]
      game.hint(next, to ? `${why} ${to} to go.` : '')
      setLit({ marks: next, h: r.path[0][1] })
    })
  }
  const onCheck = () => solver.look((r) => say(r.path ? `Yes, this can still be solved. ${jumpsOf(r.path.length)} to go.` : tell(r)))
  const onSolution = () => {
    setPicked(null)
    solver.look((r) => {
      const show = (from, path) => path.map((_, i) => [...from, ...path.slice(0, i + 1)])
      if (r.path) { replay.play(show(marks, r.path)); return }
      // Lost from here: step back to the last position that works, then on.
      const from = marks.slice(0, marks.length - r.back)
      solver.solve(from, (path) => replay.play([from, ...show(from, path)]))
    })
  }

  usePuzzleKeys(game, {
    onHint,
    more: (key, e) => {
      const step = ARROWS[key]
      if (key === 'tab') setCursor({ h: cursor.h, on: false }) // Enter belongs to the buttons again
      if (won) return
      if (key === 'escape') { setPicked(null); return }
      if (key === 'enter' && cursor.on) { e.preventDefault(); press(cursor.h); return }
      if (!step) return
      e.preventDefault()
      const [r, c] = HOLES[cursor.h], [dr, dc] = step
      if (!cursor.on) { setCursor({ h: cursor.h, on: true }); return }
      if (hold != null && hold === cursor.h) {
        const to = AT[`${r + 2 * dr},${c + 2 * dc}`]
        if (to == null || !landings(on, hold).includes(to)) { say('No jump that way. Press Enter to let go of the peg.'); return }
        jump(hold, to)
        setCursor({ h: to, on: true })
      } else setCursor({ h: AT[`${r + dr},${c + dc}`] ?? cursor.h, on: true })
    },
  })

  const back = lost?.marks === marks && !won ? lost.back : 0
  const status = solver.busy ? 'Looking ahead...'
    : dead ? (left === 1 ? 'One peg left, but not in the centre.' : `No jumps left, with ${left} pegs on the board. You can go back to where it can still be solved.`)
      : marks.length ? `${left} pegs left.` : `${left} pegs. Leave one, in the centre.`
  // While it thinks, that is the news, whatever was said before.
  const shown = solver.busy ? { ...game, message: '' } : game
  const dish = (
    <Board
      on={on} pegs={pegs} won={won} stuck={dead} picked={hold} cursor={cursor.on ? cursor.h : null} lit={lit?.marks === marks ? lit.h : null} onPress={press} onJump={jump}
      onPick={(h) => { if (cursor.on) setCursor({ h: h ?? cursor.h, on: false }); pick(h) }}
    />
  )
  const wayBack = (back > 0 || (dead && !solver.busy)) && (
    <Button variant="primary" onClick={() => (back ? goBack(back) : solver.look((r) => { game.hint((m) => m); goBack(r.back) }))}>{back ? `Go back ${jumpsOf(back)}` : 'Go back'}</Button>
  )
  return (
    <GameShell title="Peg Solitaire" goal="Jump pegs off the board until one is left, in the centre." rules={RULES} controls={[{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Pick' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]} {...game.shell}>
      <PuzzleStage board={dish}>
        <PuzzleBar game={shown} status={status} action={wayBack} onHint={onHint} onCheck={onCheck} onSolution={onSolution} />
      </PuzzleStage>
    </GameShell>
  )
}

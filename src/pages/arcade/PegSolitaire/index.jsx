// /codex/peg-solitaire: macarons on a plate, eaten by jumping over them, until
// one is left in the centre.
//
//   engine.js, deal.js, levels.js   the rules and the shapes
//   solver.js, useSolver.js         hint, check and solution
//   Board.jsx, painter.js           the hands and the picture (table.js, sweets.js)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../components/ui'
import GameShell from '../../../components/arcade/GameShell'
import PuzzleBar from '../../../components/arcade/puzzle/PuzzleBar'
import PuzzleStage from '../../../components/arcade/puzzle/PuzzleStage'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import useReplay from '../../../components/arcade/puzzle/useReplay'
import { fillStage } from '../../../components/arcade/stageCanvas'
import Board from './Board'
import { deal } from './deal'
import { AT, CENTRE, HOLES, board, count, landings, solved, start, stuck, trace } from './engine'
import sounds from './sounds'
import useSolver from './useSolver'
import './pegs.css'

const RULES = [
  { heading: 'Goal', body: 'The pegs are macarons here. Clear the plate until one is left, in the golden hole in the centre.' },
  { heading: 'Jumping', body: 'A macaron jumps over the one next to it into the empty hole just beyond, straight up, down, left or right. The one it jumped over is eaten.' },
  { heading: 'How to jump', body: 'Tap a macaron and the holes it can reach turn gold, then tap one of them. Or drag it there.' },
  { heading: 'When it goes wrong', body: 'Macarons left out on the edges are the usual trouble, so bring them in early. Check tells you whether the plate can still be solved, and if not, how far to go back.' },
  { heading: 'Keyboard', body: 'Arrow keys move around the plate. Enter picks up a macaron, then an arrow jumps that way. Enter again lets go.\nZ undoes, Y redoes, H makes a jump for you, N brings a new plate.' },
  { heading: 'Difficulty', body: 'Easy has small shapes of 5 to 10 macarons and Medium 12 to 21. Hard starts with the full plate of 32 and only the centre empty, then goes on to other large shapes. Every one can be solved.' },
]
const ARROWS = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }
const jumpsOf = (n) => `${n} ${n === 1 ? 'jump' : 'jumps'}`

export default function PegSolitaire() {
  const game = usePuzzle({ slug: 'peg-solitaire', deal, start, solved })
  const { puzzle, marks, won, play, say } = game
  const on = useMemo(() => board(puzzle, marks), [puzzle, marks])
  const pegs = useMemo(() => trace(puzzle, marks), [puzzle, marks])
  const left = count(on), dead = !won && stuck(on)
  const solver = useSolver(puzzle, marks)
  const replay = useReplay(game, 480)
  const [picked, setPicked] = useState(null)
  const [cursor, setCursor] = useState({ h: CENTRE, on: false })
  const [lit, setLit] = useState(null) // { marks, h }: where a hint has just landed
  const [lost, setLost] = useState(null) // { marks, back }: what the solver said about this position
  const stage = useRef(null), canvas = useRef(null), card = useRef(null)

  // Every change sounds, whoever made it: a hand, a hint, the solution.
  const heard = useRef({ puzzle, marks })
  useEffect(() => {
    const was = heard.current
    heard.current = { puzzle, marks }
    if (was.puzzle !== puzzle) { sounds.fresh(); return }
    if (was.marks === marks) return
    if (marks.length < was.marks.length) { sounds.back(); return }
    let run = 0
    for (let i = marks.length - 1; i > 0 && marks[i][0] === marks[i - 1][1]; i--) run++
    sounds.jump(run)
  }, [puzzle, marks])

  useEffect(() => { setPicked(null) }, [puzzle])
  const hold = picked != null && on[picked] ? picked : null // undo can take the picked peg away

  const jump = useCallback((from, to) => {
    const next = [...marks, [from, to]]
    play(next)
    setPicked(landings(board(puzzle, next), to).length ? to : null)
  }, [marks, play, puzzle])
  const pick = useCallback((h) => { replay.stop(); setPicked(h) }, [replay.stop]) // eslint-disable-line react-hooks/exhaustive-deps
  const press = useCallback((h) => {
    if (won) return
    replay.stop()
    if (hold != null && landings(on, hold).includes(h)) { jump(hold, h); return }
    if (!on[h] || h === hold) { setPicked(null); return }
    if (!landings(on, h).length) { setPicked(null); sounds.no(); say(dead ? '' : 'That one has nothing to jump right now.'); return }
    say('')
    sounds.pick()
    setPicked(h)
  }, [won, on, hold, dead, jump, say, replay.stop]) // eslint-disable-line react-hooks/exhaustive-deps

  const goBack = (n) => {
    for (let i = 0; i < n; i++) game.undo()
    setPicked(null)
    say(`Back at ${left + n}. From here it can be solved.`)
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
      setLit({ marks: next, h: r.path[0][1], at: performance.now() + 250 })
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
        if (to == null || !landings(on, hold).includes(to)) { sounds.no(); say('No jump that way. Press Enter to let go.'); return }
        jump(hold, to)
        setCursor({ h: to, on: true })
      } else setCursor({ h: AT[`${r + dr},${c + dc}`] ?? cursor.h, on: true })
    },
  })

  const back = lost?.marks === marks && !won ? lost.back : 0
  const status = solver.busy ? 'Looking ahead...'
    : dead ? (left === 1 ? 'One macaron left, but not in the centre.' : `No jumps left, with ${left} on the plate. You can go back to where it can still be solved.`)
      : marks.length ? `${left} macarons left.` : `${left} macarons. Leave one, in the golden centre.`
  // While it thinks, that is the news, whatever was said before.
  const shown = solver.busy ? { ...game, message: '' } : game
  const dish = (
    <Board
      stage={stage} canvas={canvas} card={card} puzzle={puzzle}
      on={on} pegs={pegs} won={won} stuck={dead} picked={hold} cursor={cursor.on ? cursor.h : null} lit={lit?.marks === marks ? lit : null} onPress={press} onJump={jump}
      onPick={(h) => { if (cursor.on) setCursor({ h: h ?? cursor.h, on: false }); pick(h) }}
    />
  )
  const wayBack = (back > 0 || (dead && !solver.busy)) && (
    <Button variant="primary" onClick={() => (back ? goBack(back) : solver.look((r) => { game.hint((m) => m); goBack(r.back) }))}>{back ? `Go back ${jumpsOf(back)}` : 'Go back'}</Button>
  )
  return (
    <GameShell title="Peg Solitaire" goal="Jump over macarons to eat them, until one is left in the centre." hue="#e58fa0" rules={RULES} controls={[{ key: '← ↑ ↓ →', label: 'Move' }, { key: 'Enter', label: 'Pick' }, { key: 'Z', label: 'Undo' }, { key: 'H', label: 'Hint' }]} {...game.shell}>
      <div ref={stage} className="peg-table">
        <canvas ref={canvas} data-scenery style={fillStage} aria-hidden="true" />
        <PuzzleStage className="peg-puzzle" board={dish}>
          <div ref={card} className="peg-card">
            <PuzzleBar game={shown} status={status} action={wayBack} onHint={onHint} onCheck={onCheck} onSolution={onSolution} />
          </div>
        </PuzzleStage>
      </div>
    </GameShell>
  )
}

// /codex/kakuro: a crossword of sums.
import { useState } from 'react'
import GameShell from '../../../components/arcade/GameShell'
import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import NumberPad from '../../../components/arcade/puzzle/NumberPad'
import PuzzleBar from '../../../components/arcade/puzzle/PuzzleBar'
import PuzzleStage from '../../../components/arcade/puzzle/PuzzleStage'
import usePuzzle, { usePuzzleKeys } from '../../../components/arcade/puzzle/usePuzzle'
import { BANK } from './bank'
import Board from './Board'
import { digitsIn, layout, LEVELS, note, readRun, solved, start, vary, write } from './engine'
import { nextStep, runName } from './logic'
import { RULES } from './rules'
import './kakuro.css'

const deal = (mode) => vary(BANK[mode][pickFresh('kakuro', mode, BANK[mode].length)], LEVELS[mode], Math.floor(Math.random() * 16))

const CONTROLS = [{ key: '← ↑ ↓ →', label: 'Move' }, { key: '1-9', label: 'Digit' }, { key: 'P', label: 'Notes' }, { key: 'H', label: 'Hint' }]
const STEP = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0] }

// The sets of digits that still fit the lit run.
function Sets({ run, d }) {
  const { sets, used, done, twice } = readRun(run, d)
  return (
    <span className="kk-sets" data-down={run.down ? '' : undefined}>
      <b>{runName(run)}</b>
      {done ? <span>adds up</span> : !sets.length ? <span className="kk-no">{twice ? 'has a digit twice' : 'can no longer add up'}</span>
        : sets.map((m) => <span key={m} className="kk-set">{digitsIn(m).map((x) => <i key={x} data-used={used & (1 << x) ? '' : undefined}>{x}</i>)}</span>)}
    </span>
  )
}

export default function Kakuro() {
  const game = usePuzzle({ slug: 'kakuro', deal, start, solved })
  const { puzzle, marks, won } = game
  const grid = layout(puzzle)
  const [notes, setNotes] = useState(false)
  // The chosen cell and direction, and what Check found. Each belongs to one
  // puzzle or one position, and is ignored once that has changed.
  const [picked, setPicked] = useState({})
  const [checked, setChecked] = useState({})
  const { i: sel, down } = picked.puzzle === puzzle ? picked : { i: grid.white[0], down: false }
  const wrong = checked.marks === marks ? checked.wrong : []

  const point = (i, dir) => setPicked({ puzzle, i, down: dir })
  const choose = (i, dir) => { game.say(''); point(i, dir) }
  const enter = (digit, asNote = notes) => {
    if (won) return
    const next = asNote && digit ? note(marks, sel, digit) : write(puzzle, marks, sel, digit)
    if (next === marks) return
    game.play((m) => (asNote && digit ? note(m, sel, digit) : write(puzzle, m, sel, digit)))
    if (grid.runsAt[sel].some((run) => readRun(run, next.d).done && !readRun(run, marks.d).done)) game.sfx.beep({ freq: 780, type: 'sine', dur: 0.14, gain: 0.05, sweep: 260 })
    else if (digit) game.sfx.pop()
  }

  const mistakes = () => grid.white.filter((i) => marks.d[i] && marks.d[i] !== puzzle.sol[i])
  const hint = () => {
    const [bad] = mistakes()
    if (bad != null) {
      point(bad, down)
      game.hint((m) => write(puzzle, m, bad, 0), `Row ${Math.floor(bad / grid.w)}, column ${bad % grid.w} cannot be ${marks.d[bad]}, so that digit is gone.`)
      return
    }
    const step = nextStep(puzzle, marks.d)
    if (!step) return
    point(step.i, step.down ?? down)
    game.hint((m) => write(puzzle, m, step.i, step.digit), step.why)
  }
  const check = () => {
    const bad = mistakes()
    setChecked({ marks, wrong: bad })
    game.say(bad.length ? `${bad.length === 1 ? '1 digit is' : `${bad.length} digits are`} wrong, marked in red.` : 'No mistakes so far.')
  }
  const solution = () => game.reveal({ d: puzzle.sol.slice(), p: puzzle.sol.map(() => 0) })

  usePuzzleKeys(game, {
    onHint: hint,
    more: (key, e) => {
      if (won) return
      const digit = Number(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? (/^[1-9]$/.test(key) ? key : 0))
      if (STEP[key]) {
        e.preventDefault()
        // On to the next white cell that way, over any black ones.
        const [x, y] = STEP[key]
        let c = sel % grid.w, r = Math.floor(sel / grid.w)
        do { c += x; r += y } while (c > 0 && r > 0 && c < grid.w && r < grid.h && !puzzle.sol[r * grid.w + c])
        const inside = c > 0 && r > 0 && c < grid.w && r < grid.h
        choose(inside ? r * grid.w + c : sel, Boolean(y))
      } else if (digit) enter(digit, notes !== e.shiftKey)
      else if (key === 'backspace' || key === 'delete' || key === '0') { e.preventDefault(); enter(0) }
      else if (key === 'p') setNotes((on) => !on)
      else if (key === 'enter' || key === ' ') { e.preventDefault(); choose(sel, !down) }
    },
  })

  const board = (
    <Board
      grid={grid} marks={marks} sel={sel} down={down} wrong={wrong} won={won}
      onCell={(i) => choose(i, i === sel ? !down : down)}
      onRun={(run) => choose(run.cells.includes(sel) ? sel : run.cells.find((i) => !marks.d[i]) ?? run.cells[0], run.down)}
    />
  )
  return (
    <GameShell title="Kakuro" goal="Fill in 1 to 9 so that each run adds up to its clue." rules={RULES} controls={CONTROLS} {...game.shell}>
      <PuzzleStage className="kk" board={board} shape={grid.w / grid.h}>
        <PuzzleBar game={game} onHint={hint} onCheck={check} onSolution={solution} status={<Sets run={grid.runsAt[sel][down ? 1 : 0]} d={marks.d} />}>
          <NumberPad notes={notes} onNotes={() => setNotes((on) => !on)} onDigit={(x) => enter(x)} onErase={() => enter(0)} disabled={won} />
        </PuzzleBar>
      </PuzzleStage>
    </GameShell>
  )
}
